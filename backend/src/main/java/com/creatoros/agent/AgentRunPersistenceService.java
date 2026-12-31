package com.creatoros.agent;

import com.creatoros.agent.AgentArtifacts.HookTaskMode;
import com.creatoros.agent.AgentArtifacts.ManagerPlanOutput;
import com.creatoros.agent.AgentArtifacts.PlannedStep;
import com.creatoros.agent.AgentArtifacts.ScriptDraftOutput;
import com.creatoros.agent.AgentExecutionContext.ScriptReferenceSnapshot;
import com.creatoros.agent.AgentRunDtos.AgentRunResponse;
import com.creatoros.agent.AgentRunDtos.AgentRunSummaryResponse;
import com.creatoros.agent.AgentRunDtos.ApplyAgentScriptRequest;
import com.creatoros.agent.AgentRunDtos.ApplyAgentScriptResponse;
import com.creatoros.agent.AgentRunDtos.StartAgentRunRequest;
import com.creatoros.agent.SpecializedAgent.AgentStepExecutionResult;
import com.creatoros.ai.AiServiceException;
import com.creatoros.common.ConflictException;
import com.creatoros.common.ResourceNotFoundException;
import com.creatoros.project.Project;
import com.creatoros.project.ProjectRepository;
import com.creatoros.script.Script;
import com.creatoros.script.ScriptDtos.CreateScriptRequest;
import com.creatoros.script.ScriptDtos.ScriptResponse;
import com.creatoros.script.ScriptRepository;
import com.creatoros.script.ScriptService;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

/**
 * Short-transaction persistence boundary for multi-agent runs, step updates, cancellation
 * state checks, and explicit Studio script promotion.
 */
@Service
public class AgentRunPersistenceService {

    private final AgentRunRepository agentRunRepository;
    private final AgentStepRepository agentStepRepository;
    private final ProjectRepository projectRepository;
    private final ScriptRepository scriptRepository;
    private final ScriptService scriptService;
    private final ObjectMapper objectMapper;

    public AgentRunPersistenceService(
            AgentRunRepository agentRunRepository,
            AgentStepRepository agentStepRepository,
            ProjectRepository projectRepository,
            ScriptRepository scriptRepository,
            ScriptService scriptService,
            ObjectMapper objectMapper
    ) {
        this.agentRunRepository = agentRunRepository;
        this.agentStepRepository = agentStepRepository;
        this.projectRepository = projectRepository;
        this.scriptRepository = scriptRepository;
        this.scriptService = scriptService;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public List<AgentRunSummaryResponse> listRunsForProject(Long projectId) {
        if (!projectRepository.existsById(projectId)) {
            throw new ResourceNotFoundException("Project not found with id: " + projectId);
        }
        return agentRunRepository.findByProjectIdOrderByCreatedAtDescIdDesc(projectId)
                .stream()
                .map(AgentRunSummaryResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AgentRunSummaryResponse> findRecentWorkspaceRuns(int limit) {
        return agentRunRepository.findRecentWithProject(PageRequest.of(0, Math.max(1, limit)))
                .stream()
                .map(AgentRunSummaryResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public AgentRunResponse getRunDetail(Long projectId, Long runId) {
        AgentRun run = findOwnedRun(projectId, runId);
        List<AgentStep> steps = agentStepRepository.findByAgentRunIdOrderByStepOrderAscIdAsc(runId);
        return AgentRunResponse.from(run, steps, objectMapper);
    }

    @Transactional(readOnly = true)
    public AgentRunResponse getRunSnapshot(Long runId) {
        AgentRun run = agentRunRepository.findById(runId)
                .orElseThrow(() -> new ResourceNotFoundException("Agent run not found with id: " + runId));
        // Touch project title inside transaction before detached serialization
        run.getProject().getTitle();
        List<AgentStep> steps = agentStepRepository.findByAgentRunIdOrderByStepOrderAscIdAsc(runId);
        return AgentRunResponse.from(run, steps, objectMapper);
    }

    @Transactional
    public PendingRunTicket createPendingRun(
            Long projectId,
            StartAgentRunRequest request,
            String providerName,
            String modelName
    ) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found with id: " + projectId));

        boolean duplicateActive = agentRunRepository.existsByProjectIdAndWorkflowModeAndStatusIn(
                projectId,
                request.workflowMode(),
                List.of(AgentRunStatus.PENDING, AgentRunStatus.RUNNING)
        );
        if (duplicateActive) {
            throw new ConflictException(
                    "An active '" + request.workflowMode().getLabel()
                            + "' run is already in progress for this project. Cancel it or wait for completion before starting another.",
                    null,
                    null
            );
        }

        if (request.workflowMode() == AgentWorkflowMode.PACKAGING_SUITE && request.targetScriptId() == null) {
            throw new AiServiceException(
                    HttpStatus.BAD_REQUEST,
                    "Script Selection Required",
                    "Select an existing saved script before running Packaging Suite."
            );
        }

        ScriptReferenceSnapshot referenceScript = null;
        if (request.targetScriptId() != null) {
            Script script = scriptRepository.findByIdAndProjectId(request.targetScriptId(), projectId)
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Script " + request.targetScriptId() + " not found for project " + projectId
                    ));
            referenceScript = new ScriptReferenceSnapshot(
                    script.getId(),
                    script.getTitle(),
                    script.getHook(),
                    script.getIntroduction(),
                    script.getMainContent(),
                    script.getConclusion(),
                    script.getCallToAction()
            );
        }

        HookTaskMode hookTaskMode = request.hookTaskMode() != null
                ? request.hookTaskMode()
                : HookTaskMode.AUTO;
        String existingHook = normalizeOptionalText(request.existingHook());
        String preferredStyle = normalizeOptionalText(request.preferredStyle());

        if (hookTaskMode == HookTaskMode.IMPROVE
                && !request.workflowMode().getAllowedSpecialists().contains(AgentRole.SCRIPT)) {
            boolean hasExistingHook = existingHook != null
                    || (referenceScript != null && referenceScript.hook() != null && !referenceScript.hook().isBlank());
            if (!hasExistingHook) {
                throw new AiServiceException(
                        HttpStatus.BAD_REQUEST,
                        "Hook Content Required",
                        "Enter existing hook text or select a reference script containing a hook before running Hook Improve mode."
                );
            }
        }

        String trimmedGoal = request.goal().trim();
        AgentRun run = new AgentRun(
                project,
                request.workflowMode(),
                trimmedGoal,
                request.targetScriptId(),
                providerName,
                modelName
        );
        run.setOptionsJson(serializeRunOptions(hookTaskMode, existingHook, preferredStyle));
        AgentRun savedRun = agentRunRepository.saveAndFlush(run);

        AgentStep managerStep = new AgentStep(
                savedRun,
                1,
                AgentRole.MANAGER,
                AgentStepStatus.PENDING,
                "Analyze goal and coordinate " + request.workflowMode().getLabel()
        );
        AgentStep savedManagerStep = agentStepRepository.saveAndFlush(managerStep);

        AgentExecutionContext context = new AgentExecutionContext(
                savedRun.getId(),
                project.getId(),
                project.getTitle(),
                project.getCategory(),
                project.getFormat(),
                project.getNotes(),
                project.getStatus(),
                request.workflowMode(),
                trimmedGoal,
                referenceScript,
                null,
                null,
                null,
                null
        ).withHookOptions(hookTaskMode, existingHook, preferredStyle);

        AgentRunResponse response = AgentRunResponse.from(savedRun, List.of(savedManagerStep), objectMapper);
        return new PendingRunTicket(context, response);
    }

    private String normalizeOptionalText(String raw) {
        if (raw == null) {
            return null;
        }
        String trimmed = raw.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String serializeRunOptions(
            HookTaskMode hookTaskMode,
            String existingHook,
            String preferredStyle
    ) {
        if ((hookTaskMode == null || hookTaskMode == HookTaskMode.AUTO)
                && existingHook == null
                && preferredStyle == null) {
            return null;
        }
        Map<String, Object> options = new LinkedHashMap<>();
        options.put("hookTaskMode", hookTaskMode != null ? hookTaskMode.name() : HookTaskMode.AUTO.name());
        if (existingHook != null) {
            options.put("existingHook", AgentPromptSanitizer.truncate(existingHook, 1200));
        }
        if (preferredStyle != null) {
            options.put("preferredStyle", preferredStyle);
        }
        try {
            return objectMapper.writeValueAsString(options);
        } catch (Exception ex) {
            return null;
        }
    }

    @Transactional
    public StepTransitionResult startRunAndManagerStep(Long runId, String modelName) {
        AgentRun run = agentRunRepository.findById(runId).orElse(null);
        if (run == null) {
            return StepTransitionResult.aborted(null);
        }

        if (run.isCancelRequested() || run.getStatus() == AgentRunStatus.CANCELLED) {
            AgentRunResponse cancelled = finalizeCancelledInternal(run, null);
            return StepTransitionResult.aborted(cancelled);
        }

        if (run.getStatus().isTerminal()) {
            return StepTransitionResult.aborted(buildSnapshot(run));
        }

        Instant now = Instant.now();
        run.setStatus(AgentRunStatus.RUNNING);
        if (run.getStartedAt() == null) {
            run.setStartedAt(now);
        }
        agentRunRepository.saveAndFlush(run);

        List<AgentStep> steps = agentStepRepository.findByAgentRunIdOrderByStepOrderAscIdAsc(runId);
        if (!steps.isEmpty()) {
            AgentStep managerStep = steps.getFirst();
            managerStep.setStatus(AgentStepStatus.RUNNING);
            managerStep.setModel(modelName);
            managerStep.setStartedAt(now);
            agentStepRepository.saveAndFlush(managerStep);
        }

        return StepTransitionResult.proceed(buildSnapshot(run));
    }

    @Transactional
    public StepTransitionResult completeManagerAndQueueSpecialists(
            Long runId,
            AgentStepExecutionResult managerResult,
            ManagerPlanOutput plan,
            long durationMs
    ) {
        AgentRun run = agentRunRepository.findById(runId).orElse(null);
        if (run == null) {
            return StepTransitionResult.aborted(null);
        }

        if (run.isCancelRequested() || run.getStatus() == AgentRunStatus.CANCELLED) {
            AgentRunResponse cancelled = finalizeCancelledInternal(run, 1);
            return StepTransitionResult.aborted(cancelled);
        }

        Instant now = Instant.now();
        List<AgentStep> steps = agentStepRepository.findByAgentRunIdOrderByStepOrderAscIdAsc(runId);
        if (!steps.isEmpty()) {
            AgentStep managerStep = steps.getFirst();
            managerStep.setStatus(AgentStepStatus.COMPLETED);
            managerStep.setInputSummary(managerResult.inputSummary());
            managerStep.setOutputJson(managerResult.outputJson());
            managerStep.setOutputPreview(managerResult.outputPreview());
            managerStep.setModel(managerResult.model());
            managerStep.setDurationMs(durationMs);
            managerStep.setCompletedAt(now);
            agentStepRepository.saveAndFlush(managerStep);
        }

        run.setManagerPlanJson(managerResult.outputJson());
        agentRunRepository.saveAndFlush(run);

        List<AgentStep> specialistSteps = new ArrayList<>();
        List<PlannedStep> planned = plan.steps();
        for (int i = 0; i < planned.size(); i++) {
            PlannedStep plannedStep = planned.get(i);
            specialistSteps.add(new AgentStep(
                    run,
                    i + 2,
                    plannedStep.agentRole(),
                    AgentStepStatus.PENDING,
                    AgentPromptSanitizer.truncate(plannedStep.stepObjective(), 500)
            ));
        }
        agentStepRepository.saveAllAndFlush(specialistSteps);

        return StepTransitionResult.proceed(buildSnapshot(run));
    }

    @Transactional
    public StepTransitionResult markStepRunning(Long runId, int stepOrder, String modelName) {
        AgentRun run = agentRunRepository.findById(runId).orElse(null);
        if (run == null) {
            return StepTransitionResult.aborted(null);
        }

        if (run.isCancelRequested() || run.getStatus() == AgentRunStatus.CANCELLED) {
            AgentRunResponse cancelled = finalizeCancelledInternal(run, stepOrder);
            return StepTransitionResult.aborted(cancelled);
        }

        List<AgentStep> steps = agentStepRepository.findByAgentRunIdOrderByStepOrderAscIdAsc(runId);
        Instant now = Instant.now();
        for (AgentStep step : steps) {
            if (step.getStepOrder() == stepOrder) {
                step.setStatus(AgentStepStatus.RUNNING);
                step.setModel(modelName);
                step.setStartedAt(now);
                agentStepRepository.saveAndFlush(step);
                break;
            }
        }

        return StepTransitionResult.proceed(buildSnapshot(run));
    }

    @Transactional
    public StepTransitionResult completeStep(
            Long runId,
            int stepOrder,
            AgentStepExecutionResult result,
            long durationMs
    ) {
        AgentRun run = agentRunRepository.findById(runId).orElse(null);
        if (run == null) {
            return StepTransitionResult.aborted(null);
        }

        if (run.isCancelRequested() || run.getStatus() == AgentRunStatus.CANCELLED) {
            AgentRunResponse cancelled = finalizeCancelledInternal(run, stepOrder);
            return StepTransitionResult.aborted(cancelled);
        }

        Instant now = Instant.now();
        List<AgentStep> steps = agentStepRepository.findByAgentRunIdOrderByStepOrderAscIdAsc(runId);
        for (AgentStep step : steps) {
            if (step.getStepOrder() == stepOrder) {
                step.setStatus(AgentStepStatus.COMPLETED);
                step.setInputSummary(result.inputSummary());
                step.setOutputJson(result.outputJson());
                step.setOutputPreview(result.outputPreview());
                step.setModel(result.model());
                step.setDurationMs(durationMs);
                step.setCompletedAt(now);
                agentStepRepository.saveAndFlush(step);
                break;
            }
        }

        return StepTransitionResult.proceed(buildSnapshot(run));
    }

    @Transactional
    public AgentRunResponse markStepAndRunFailed(
            Long runId,
            int stepOrder,
            String errorMessage,
            long durationMs
    ) {
        AgentRun run = agentRunRepository.findById(runId).orElse(null);
        if (run == null) {
            return null;
        }

        if (run.isCancelRequested() || run.getStatus() == AgentRunStatus.CANCELLED) {
            return finalizeCancelledInternal(run, stepOrder);
        }

        Instant now = Instant.now();
        String safeMessage = AgentPromptSanitizer.truncate(
                errorMessage != null && !errorMessage.isBlank() ? errorMessage : "Agent step failed.",
                1000
        );

        List<AgentStep> steps = agentStepRepository.findByAgentRunIdOrderByStepOrderAscIdAsc(runId);
        for (AgentStep step : steps) {
            if (step.getStepOrder() == stepOrder) {
                step.setStatus(AgentStepStatus.FAILED);
                step.setErrorMessage(safeMessage);
                step.setDurationMs(durationMs);
                step.setCompletedAt(now);
            } else if (step.getStatus() == AgentStepStatus.PENDING || step.getStatus() == AgentStepStatus.RUNNING) {
                step.setStatus(AgentStepStatus.SKIPPED);
                step.setCompletedAt(now);
            }
        }
        agentStepRepository.saveAllAndFlush(steps);

        run.setStatus(AgentRunStatus.FAILED);
        run.setErrorMessage(safeMessage);
        run.setCompletedAt(now);
        agentRunRepository.saveAndFlush(run);

        return buildSnapshot(run);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public AgentRunResponse markDispatchFailed(Long runId, String errorMessage) {
        return markStepAndRunFailed(runId, 1, errorMessage, 0L);
    }

    @Transactional
    public AgentRunResponse completeRun(Long runId, String finalSummary) {
        AgentRun run = agentRunRepository.findById(runId).orElse(null);
        if (run == null) {
            return null;
        }

        if (run.isCancelRequested() || run.getStatus() == AgentRunStatus.CANCELLED) {
            return finalizeCancelledInternal(run, null);
        }

        run.setStatus(AgentRunStatus.COMPLETED);
        run.setFinalSummary(AgentPromptSanitizer.truncate(finalSummary, 10000));
        run.setCompletedAt(Instant.now());
        agentRunRepository.saveAndFlush(run);
        return buildSnapshot(run);
    }

    @Transactional
    public AgentRunResponse finalizeCancelledRun(Long runId, Integer activeStepOrder) {
        AgentRun run = agentRunRepository.findById(runId).orElse(null);
        if (run == null) {
            return null;
        }
        return finalizeCancelledInternal(run, activeStepOrder);
    }

    @Transactional(readOnly = true)
    public boolean isCancellationRequested(Long runId) {
        return agentRunRepository.findById(runId)
                .map(run -> run.isCancelRequested() || run.getStatus() == AgentRunStatus.CANCELLED)
                .orElse(true);
    }

    @Transactional
    public CancellationResult requestCancellation(Long projectId, Long runId) {
        AgentRun run = findOwnedRun(projectId, runId);

        if (run.getStatus() == AgentRunStatus.COMPLETED || run.getStatus() == AgentRunStatus.FAILED) {
            throw new ConflictException(
                    "Cannot cancel a run that has already finished with status " + run.getStatus() + ".",
                    run.getVersion(),
                    run.getUpdatedAt()
            );
        }

        if (run.getStatus() == AgentRunStatus.CANCELLED) {
            return new CancellationResult(buildSnapshot(run), false);
        }

        run.setCancelRequested(true);
        if (run.getStatus() == AgentRunStatus.PENDING) {
            AgentRunResponse finalized = finalizeCancelledInternal(run, null);
            return new CancellationResult(finalized, true);
        }

        agentRunRepository.saveAndFlush(run);
        return new CancellationResult(buildSnapshot(run), true);
    }

    @Transactional
    public ApplyAgentScriptResponse applyScriptOutput(
            Long projectId,
            Long runId,
            ApplyAgentScriptRequest request
    ) {
        AgentRun run = findOwnedRun(projectId, runId);

        AgentStep scriptStep = agentStepRepository
                .findFirstByAgentRunIdAndAgentRoleOrderByStepOrderDescIdDesc(runId, AgentRole.SCRIPT)
                .filter(step -> step.getStatus() == AgentStepStatus.COMPLETED)
                .orElseThrow(() -> new AiServiceException(
                        HttpStatus.BAD_REQUEST,
                        "Script Draft Not Ready",
                        "No completed Script Agent deliverable is available to create a Studio script."
                ));

        ScriptDraftOutput draft;
        try {
            draft = objectMapper.readValue(scriptStep.getOutputJson(), ScriptDraftOutput.class);
            draft.validate();
        } catch (Exception ex) {
            throw new AiServiceException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid Script Artifact",
                    "The stored Script Agent deliverable could not be validated cleanly.",
                    ex
            );
        }

        String title = (request != null && request.titleOverride() != null && !request.titleOverride().isBlank())
                ? request.titleOverride().trim()
                : draft.title().trim();

        ScriptResponse createdScript = scriptService.createScript(
                projectId,
                new CreateScriptRequest(
                        title,
                        draft.hook(),
                        draft.introduction(),
                        draft.mainContent(),
                        draft.conclusion(),
                        draft.callToAction()
                )
        );

        run.setAppliedScriptId(createdScript.id());
        agentRunRepository.saveAndFlush(run);

        return new ApplyAgentScriptResponse(run.getId(), projectId, createdScript);
    }

    private AgentRun findOwnedRun(Long projectId, Long runId) {
        if (!projectRepository.existsById(projectId)) {
            throw new ResourceNotFoundException("Project not found with id: " + projectId);
        }
        return agentRunRepository.findByIdAndProjectId(runId, projectId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Agent run " + runId + " not found for project " + projectId
                ));
    }

    private AgentRunResponse finalizeCancelledInternal(AgentRun run, Integer currentStepOrder) {
        Instant now = Instant.now();
        run.setCancelRequested(true);
        run.setStatus(AgentRunStatus.CANCELLED);
        if (run.getCompletedAt() == null) {
            run.setCompletedAt(now);
        }

        List<AgentStep> steps = agentStepRepository.findByAgentRunIdOrderByStepOrderAscIdAsc(run.getId());
        for (AgentStep step : steps) {
            if (step.getStatus() == AgentStepStatus.COMPLETED
                    || step.getStatus() == AgentStepStatus.FAILED
                    || step.getStatus() == AgentStepStatus.SKIPPED
                    || step.getStatus() == AgentStepStatus.CANCELLED) {
                continue;
            }
            if (currentStepOrder != null && step.getStepOrder() == currentStepOrder) {
                step.setStatus(AgentStepStatus.CANCELLED);
                step.setErrorMessage("Cancelled before completion.");
                if (step.getStartedAt() != null && step.getCompletedAt() == null) {
                    step.setCompletedAt(now);
                    step.setDurationMs(Math.max(0L, now.toEpochMilli() - step.getStartedAt().toEpochMilli()));
                }
            } else if (step.getStatus() == AgentStepStatus.RUNNING) {
                step.setStatus(AgentStepStatus.CANCELLED);
                step.setErrorMessage("Cancelled before completion.");
                step.setCompletedAt(now);
            } else {
                step.setStatus(AgentStepStatus.CANCELLED);
            }
        }
        agentStepRepository.saveAllAndFlush(steps);
        agentRunRepository.saveAndFlush(run);
        return buildSnapshot(run);
    }

    private AgentRunResponse buildSnapshot(AgentRun run) {
        // Initialize project title inside current persistence context before detaching
        run.getProject().getTitle();
        List<AgentStep> steps = agentStepRepository.findByAgentRunIdOrderByStepOrderAscIdAsc(run.getId());
        return AgentRunResponse.from(run, steps, objectMapper);
    }

    public record PendingRunTicket(
            AgentExecutionContext context,
            AgentRunResponse initialResponse
    ) {
    }

    public record StepTransitionResult(
            boolean shouldContinue,
            AgentRunResponse snapshot
    ) {
        public static StepTransitionResult proceed(AgentRunResponse snapshot) {
            return new StepTransitionResult(true, snapshot);
        }

        public static StepTransitionResult aborted(AgentRunResponse snapshot) {
            return new StepTransitionResult(false, snapshot);
        }
    }

    public record CancellationResult(
            AgentRunResponse snapshot,
            boolean newlyCancelled
    ) {
    }
}
