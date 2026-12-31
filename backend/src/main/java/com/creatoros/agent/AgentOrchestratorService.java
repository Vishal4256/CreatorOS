package com.creatoros.agent;

import com.creatoros.agent.AgentArtifacts.HookOutput;
import com.creatoros.agent.AgentArtifacts.IdeaOutput;
import com.creatoros.agent.AgentArtifacts.ManagerPlanOutput;
import com.creatoros.agent.AgentArtifacts.PlannedStep;
import com.creatoros.agent.AgentArtifacts.ResearchOutput;
import com.creatoros.agent.AgentArtifacts.ScriptDraftOutput;
import com.creatoros.agent.AgentArtifacts.TitleOutput;
import com.creatoros.agent.AgentRunDtos.AgentRunResponse;
import com.creatoros.agent.AgentRunDtos.AgentRunSummaryResponse;
import com.creatoros.agent.AgentRunDtos.ApplyAgentScriptRequest;
import com.creatoros.agent.AgentRunDtos.ApplyAgentScriptResponse;
import com.creatoros.agent.AgentRunDtos.StartAgentRunRequest;
import com.creatoros.agent.AgentRunPersistenceService.CancellationResult;
import com.creatoros.agent.AgentRunPersistenceService.PendingRunTicket;
import com.creatoros.agent.AgentRunPersistenceService.StepTransitionResult;
import com.creatoros.agent.SpecializedAgent.AgentStepExecutionResult;
import com.creatoros.ai.AiProvider;
import com.creatoros.ai.AiServiceException;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.locks.ReentrantLock;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.task.TaskExecutor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/**
 * Coordinates Phase 4A asynchronous multi-agent runs safely using after-commit dispatch,
 * short database transactions, structured JSON agent handoffs, and cooperative cancellation.
 */
@Service
public class AgentOrchestratorService {

    private static final Logger log = LoggerFactory.getLogger(AgentOrchestratorService.class);

    private final AgentCatalogService catalogService;
    private final AgentRunPersistenceService persistenceService;
    private final AgentEventStreamService eventStreamService;
    private final TaskExecutor agentTaskExecutor;
    private final TransactionTemplate newTransactionTemplate;
    private final Map<AgentRole, SpecializedAgent> agentsByRole;

    private final ConcurrentHashMap<Long, ReentrantLock> projectLaunchLocks = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<Long, AtomicBoolean> activeCancelFlags = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<Long, Thread> activeRunThreads = new ConcurrentHashMap<>();

    public AgentOrchestratorService(
            AgentCatalogService catalogService,
            AgentRunPersistenceService persistenceService,
            AgentEventStreamService eventStreamService,
            @Qualifier("agentTaskExecutor") TaskExecutor agentTaskExecutor,
            PlatformTransactionManager transactionManager,
            List<SpecializedAgent> specializedAgents
    ) {
        this.catalogService = catalogService;
        this.persistenceService = persistenceService;
        this.eventStreamService = eventStreamService;
        this.agentTaskExecutor = agentTaskExecutor;

        this.newTransactionTemplate = new TransactionTemplate(transactionManager);
        this.newTransactionTemplate.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);

        Map<AgentRole, SpecializedAgent> map = new EnumMap<>(AgentRole.class);
        for (SpecializedAgent agent : specializedAgents) {
            map.put(agent.role(), agent);
        }
        this.agentsByRole = Map.copyOf(map);
    }

    public List<AgentRunSummaryResponse> listRunsForProject(Long projectId) {
        return persistenceService.listRunsForProject(projectId);
    }

    public AgentRunResponse getRunDetail(Long projectId, Long runId) {
        return persistenceService.getRunDetail(projectId, runId);
    }

    public SseEmitter subscribeToRunEvents(Long projectId, Long runId) {
        AgentRunResponse snapshot = persistenceService.getRunDetail(projectId, runId);
        return eventStreamService.subscribe(runId, snapshot);
    }

    public AgentRunResponse startRun(Long projectId, StartAgentRunRequest request) {
        boolean allSpecialistsReady = request.workflowMode().isEnabledInCurrentPhase()
                && request.workflowMode().getAllowedSpecialists().stream()
                        .allMatch(role -> role.isImplemented() && agentsByRole.containsKey(role));
        if (!allSpecialistsReady) {
            throw new AiServiceException(
                    HttpStatus.BAD_REQUEST,
                    "Workflow Not Enabled Yet",
                    "Workflow '" + request.workflowMode().getLabel()
                            + "' requires specialized agents that are not registered."
            );
        }

        AiProvider provider = catalogService.resolveActiveProvider();
        if (provider == null || !provider.isConfigured()) {
            throw new AiServiceException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "AI Provider Not Configured",
                    "Gemini API is not configured on the backend. Set GEMINI_API_KEY in the server environment before launching AI agents."
            );
        }

        ReentrantLock lock = projectLaunchLocks.computeIfAbsent(projectId, id -> new ReentrantLock());
        lock.lock();
        try {
            PendingRunTicket ticket = newTransactionTemplate.execute(status -> {
                PendingRunTicket created = persistenceService.createPendingRun(
                        projectId,
                        request,
                        provider.providerDisplayName(),
                        provider.modelName()
                );
                Long runId = created.initialResponse().id();
                activeCancelFlags.put(runId, new AtomicBoolean(false));
                return created;
            });

            if (ticket == null) {
                throw new AiServiceException(
                        HttpStatus.INTERNAL_SERVER_ERROR,
                        "Agent Launch Failed",
                        "Unable to initialize the agent run."
                );
            }

            // Transaction is now committed and cleaned up; safe to dispatch async execution or handle rejection
            dispatchRunAsync(ticket.context(), provider);
            return ticket.initialResponse();
        } finally {
            lock.unlock();
        }
    }

    public AgentRunResponse cancelRun(Long projectId, Long runId) {
        AtomicBoolean flag = activeCancelFlags.computeIfAbsent(runId, id -> new AtomicBoolean(true));
        flag.set(true);

        CancellationResult result = persistenceService.requestCancellation(projectId, runId);

        Thread worker = activeRunThreads.get(runId);
        if (worker != null) {
            worker.interrupt();
        }

        String eventName = result.snapshot().status().isTerminal() ? "run_finished" : "run_cancelling";
        eventStreamService.publish(runId, eventName, result.snapshot());
        return result.snapshot();
    }

    public ApplyAgentScriptResponse applyScriptOutput(
            Long projectId,
            Long runId,
            ApplyAgentScriptRequest request
    ) {
        return persistenceService.applyScriptOutput(projectId, runId, request);
    }

    private void dispatchRunAsync(AgentExecutionContext initialContext, AiProvider provider) {
        Long runId = initialContext.runId();
        try {
            agentTaskExecutor.execute(() -> executeRun(initialContext, provider));
        } catch (RuntimeException ex) {
            log.error("Background task submission rejected for agent run {}", runId, ex);
            activeCancelFlags.remove(runId);
            AgentRunResponse failed = persistenceService.markDispatchFailed(
                    runId,
                    "Unable to start background agent execution due to server capacity limits."
            );
            if (failed != null) {
                eventStreamService.publish(runId, "run_finished", failed);
            }
        }
    }

    void executeRun(AgentExecutionContext initialContext, AiProvider provider) {
        Long runId = initialContext.runId();
        activeRunThreads.put(runId, Thread.currentThread());
        int currentStepOrder = 1;
        long stepStartMs = System.currentTimeMillis();

        try {
            StepTransitionResult startState = persistenceService.startRunAndManagerStep(
                    runId,
                    provider.modelName()
            );
            if (!startState.shouldContinue()) {
                publishIfPresent(runId, "run_finished", startState.snapshot());
                return;
            }
            publishIfPresent(runId, "run_started", startState.snapshot());

            if (isCancelled(runId)) {
                AgentRunResponse cancelled = persistenceService.finalizeCancelledRun(runId, currentStepOrder);
                publishIfPresent(runId, "run_finished", cancelled);
                return;
            }

            SpecializedAgent manager = agentsByRole.get(AgentRole.MANAGER);
            if (manager == null) {
                throw new IllegalStateException("ManagerAgent bean is not registered.");
            }

            stepStartMs = System.currentTimeMillis();
            AgentStepExecutionResult managerResult = manager.execute(initialContext, provider);
            long managerDuration = Math.max(0L, System.currentTimeMillis() - stepStartMs);

            if (isCancelled(runId)) {
                AgentRunResponse cancelled = persistenceService.finalizeCancelledRun(runId, currentStepOrder);
                publishIfPresent(runId, "run_finished", cancelled);
                return;
            }

            ManagerPlanOutput plan = (ManagerPlanOutput) managerResult.parsedArtifact();
            StepTransitionResult plannedState = persistenceService.completeManagerAndQueueSpecialists(
                    runId,
                    managerResult,
                    plan,
                    managerDuration
            );
            if (!plannedState.shouldContinue()) {
                publishIfPresent(runId, "run_finished", plannedState.snapshot());
                return;
            }
            publishIfPresent(runId, "step_completed", plannedState.snapshot());

            AgentExecutionContext context = initialContext.withManagerPlan(plan);
            List<PlannedStep> steps = plan.steps();

            for (int i = 0; i < steps.size(); i++) {
                PlannedStep plannedStep = steps.get(i);
                currentStepOrder = i + 2;

                if (isCancelled(runId)) {
                    AgentRunResponse cancelled = persistenceService.finalizeCancelledRun(runId, null);
                    publishIfPresent(runId, "run_finished", cancelled);
                    return;
                }

                SpecializedAgent specialist = agentsByRole.get(plannedStep.agentRole());
                if (specialist == null) {
                    throw new AgentOutputValidationException(
                            "Unsupported or unimplemented agent role requested: " + plannedStep.agentRole()
                    );
                }

                StepTransitionResult runningState = persistenceService.markStepRunning(
                        runId,
                        currentStepOrder,
                        provider.modelName()
                );
                if (!runningState.shouldContinue()) {
                    publishIfPresent(runId, "run_finished", runningState.snapshot());
                    return;
                }
                publishIfPresent(runId, "step_started", runningState.snapshot());

                stepStartMs = System.currentTimeMillis();
                AgentStepExecutionResult stepResult = specialist.execute(context.forStep(plannedStep), provider);
                long stepDuration = Math.max(0L, System.currentTimeMillis() - stepStartMs);

                if (isCancelled(runId)) {
                    AgentRunResponse cancelled = persistenceService.finalizeCancelledRun(runId, currentStepOrder);
                    publishIfPresent(runId, "run_finished", cancelled);
                    return;
                }

                StepTransitionResult completedStepState = persistenceService.completeStep(
                        runId,
                        currentStepOrder,
                        stepResult,
                        stepDuration
                );
                if (!completedStepState.shouldContinue()) {
                    publishIfPresent(runId, "run_finished", completedStepState.snapshot());
                    return;
                }
                publishIfPresent(runId, "step_completed", completedStepState.snapshot());

                if (plannedStep.agentRole() == AgentRole.RESEARCH
                        && stepResult.parsedArtifact() instanceof ResearchOutput researchOutput) {
                    context = context.withResearchOutput(researchOutput);
                } else if (plannedStep.agentRole() == AgentRole.IDEA
                        && stepResult.parsedArtifact() instanceof IdeaOutput ideaOutput) {
                    context = context.withIdeaOutput(ideaOutput);
                } else if (plannedStep.agentRole() == AgentRole.SCRIPT
                        && stepResult.parsedArtifact() instanceof ScriptDraftOutput scriptDraft) {
                    context = context.withScriptDraft(scriptDraft);
                } else if (plannedStep.agentRole() == AgentRole.HOOK
                        && stepResult.parsedArtifact() instanceof HookOutput hookOutput) {
                    context = context.withHookOutput(hookOutput);
                } else if (plannedStep.agentRole() == AgentRole.TITLE
                        && stepResult.parsedArtifact() instanceof TitleOutput titleOutput) {
                    context = context.withTitleOutput(titleOutput);
                }
            }

            if (isCancelled(runId)) {
                AgentRunResponse cancelled = persistenceService.finalizeCancelledRun(runId, null);
                publishIfPresent(runId, "run_finished", cancelled);
                return;
            }

            String summary = buildFinalSummary(context);
            AgentRunResponse completed = persistenceService.completeRun(runId, summary);
            publishIfPresent(runId, "run_finished", completed);
        } catch (Exception ex) {
            long failureDuration = Math.max(0L, System.currentTimeMillis() - stepStartMs);
            if (isCancelled(runId)) {
                log.info("Agent run {} aborted cleanly due to cancellation.", runId);
                AgentRunResponse cancelled = persistenceService.finalizeCancelledRun(runId, currentStepOrder);
                publishIfPresent(runId, "run_finished", cancelled);
            } else {
                log.warn("Agent run {} failed at step {}: {}", runId, currentStepOrder, ex.getMessage());
                AgentRunResponse failed = persistenceService.markStepAndRunFailed(
                        runId,
                        currentStepOrder,
                        ex.getMessage(),
                        failureDuration
                );
                publishIfPresent(runId, "step_failed", failed);
                publishIfPresent(runId, "run_finished", failed);
            }
        } finally {
            activeRunThreads.remove(runId);
            activeCancelFlags.remove(runId);
            Thread.interrupted();
        }
    }

    private boolean isCancelled(Long runId) {
        AtomicBoolean flag = activeCancelFlags.get(runId);
        if (flag != null && flag.get()) {
            return true;
        }
        return persistenceService.isCancellationRequested(runId);
    }

    private String buildFinalSummary(AgentExecutionContext context) {
        StringBuilder summary = new StringBuilder();
        if (context.managerPlan() != null) {
            summary.append(context.managerPlan().interpretedGoal());
        }
        if (context.ideaOutput() != null) {
            summary.append(" Recommended concept: \"")
                    .append(context.ideaOutput().recommendedConcept().workingTitle())
                    .append("\".");
        }
        if (context.scriptDraft() != null) {
            summary.append(" Script drafted: \"").append(context.scriptDraft().title()).append("\".");
        }
        if (context.hookOutput() != null) {
            summary.append(" Generated ")
                    .append(context.hookOutput().variations().size())
                    .append(" hook variation(s).");
        }
        if (context.titleOutput() != null) {
            TitleOutput titles = context.titleOutput();
            summary.append(" Recommended title: \"")
                    .append(titles.options().get(titles.recommendedIndex()).title())
                    .append("\".");
        }
        if (context.workflowMode() == AgentWorkflowMode.COMPLETE_PACKAGE
                || context.workflowMode() == AgentWorkflowMode.PACKAGING_SUITE) {
            summary.append(" Review deliverables and save approved selections to your Video Package.");
        } else if (context.workflowMode().getAllowedSpecialists().contains(AgentRole.SCRIPT)) {
            summary.append(" Script artifact ready for review and optional Studio promotion.");
        }
        return summary.toString().trim();
    }

    private void publishIfPresent(Long runId, String eventName, AgentRunResponse snapshot) {
        if (snapshot != null) {
            eventStreamService.publish(runId, eventName, snapshot);
        }
    }
}
