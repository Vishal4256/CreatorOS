package com.creatoros.agent;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.creatoros.agent.AgentRunDtos.AgentRunResponse;
import com.creatoros.agent.AgentRunDtos.StartAgentRunRequest;
import com.creatoros.ai.AiGenerationCommand;
import com.creatoros.ai.AiGenerationResult;
import com.creatoros.ai.AiProperties;
import com.creatoros.ai.AiProvider;
import com.creatoros.project.Project;
import com.creatoros.project.ProjectRepository;
import com.creatoros.project.ProjectStatus;
import com.creatoros.script.ScriptRepository;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.task.TaskExecutor;
import org.springframework.core.task.TaskRejectedException;
import org.springframework.transaction.PlatformTransactionManager;

@SpringBootTest
class AgentOrchestratorServiceTest {

    @Autowired
    private AgentRunPersistenceService persistenceService;

    @Autowired
    private AgentEventStreamService eventStreamService;

    @Autowired
    private PlatformTransactionManager transactionManager;

    @Autowired
    private List<SpecializedAgent> specializedAgents;

    @Autowired
    private ProjectRepository projectRepository;

    @Autowired
    private ScriptRepository scriptRepository;

    @Autowired
    private AgentRunRepository agentRunRepository;

    @Autowired
    private AgentStepRepository agentStepRepository;

    @BeforeEach
    void setUp() {
        cleanDatabase();
    }

    @AfterEach
    void tearDown() {
        cleanDatabase();
    }

    private void cleanDatabase() {
        agentStepRepository.deleteAll();
        agentRunRepository.deleteAll();
        scriptRepository.deleteAll();
        projectRepository.deleteAll();
    }

    private AgentOrchestratorService buildOrchestrator(AiProvider provider, TaskExecutor executor) {
        AiProperties props = new AiProperties();
        props.setProvider(provider.providerId());
        AgentCatalogService catalog = new AgentCatalogService(List.of(provider), props, specializedAgents);
        return new AgentOrchestratorService(
                catalog,
                persistenceService,
                eventStreamService,
                executor,
                transactionManager,
                specializedAgents
        );
    }

    @Test
    void executesFullPipelineInOrderPassingStructuredOutputsAcrossAgents() {
        Project project = projectRepository.saveAndFlush(
                new Project("Java Virtual Threads", "Backend", "Tutorial", "Keep examples concrete", ProjectStatus.IDEA)
        );

        List<String> capturedUserPrompts = new ArrayList<>();
        AiProvider sequentialStub = new AiProvider() {
            private int callCount = 0;

            @Override
            public String providerId() {
                return "gemini";
            }

            @Override
            public String providerDisplayName() {
                return "GEMINI";
            }

            @Override
            public boolean isConfigured() {
                return true;
            }

            @Override
            public String modelName() {
                return "gemini-3.5-flash";
            }

            @Override
            public AiGenerationResult generate(AiGenerationCommand command) {
                capturedUserPrompts.add(command.userInput());
                callCount++;
                String json = switch (callCount) {
                    case 1 -> validManagerPlanJson();
                    case 2 -> validResearchJson();
                    case 3 -> validIdeaJson();
                    case 4 -> validScriptJson();
                    default -> throw new IllegalStateException("Unexpected extra call: " + callCount);
                };
                assertEquals("application/json", command.responseMimeType());
                return new AiGenerationResult(json, "GEMINI", "gemini-3.5-flash", Instant.now());
            }
        };

        // Run task inline on caller thread so test asserts deterministically
        AgentOrchestratorService orchestrator = buildOrchestrator(sequentialStub, Runnable::run);

        AgentRunResponse started = orchestrator.startRun(
                project.getId(),
                new StartAgentRunRequest(
                        AgentWorkflowMode.FULL_PIPELINE,
                        "Explain Java 25 virtual threads for backend engineers",
                        null
                )
        );

        AgentRunResponse completed = persistenceService.getRunDetail(project.getId(), started.id());
        assertEquals(AgentRunStatus.COMPLETED, completed.status());
        assertEquals(4, completed.steps().size());
        assertEquals(AgentRole.MANAGER, completed.steps().get(0).agentRole());
        assertEquals(AgentRole.RESEARCH, completed.steps().get(1).agentRole());
        assertEquals(AgentRole.IDEA, completed.steps().get(2).agentRole());
        assertEquals(AgentRole.SCRIPT, completed.steps().get(3).agentRole());
        completed.steps().forEach(step -> assertEquals(AgentStepStatus.COMPLETED, step.status()));

        assertEquals(4, capturedUserPrompts.size());
        // Idea prompt receives Research output
        assertTrue(capturedUserPrompts.get(2).contains("<research_output>"));
        assertTrue(capturedUserPrompts.get(2).contains("Pinning under synchronized blocks"));
        // Script prompt receives both Research output and recommended Idea concept
        assertTrue(capturedUserPrompts.get(3).contains("<research_output>"));
        assertTrue(capturedUserPrompts.get(3).contains("<selected_idea>"));
        assertTrue(capturedUserPrompts.get(3).contains("Virtual Threads Without Myths"));
    }

    @Test
    void invalidAgentJsonFailsTargetStepAndSkipsRemainingWhilePreservingPriorOutputs() {
        Project project = projectRepository.saveAndFlush(
                new Project("Bad Output Project", "AI", "Explainer", null, ProjectStatus.IDEA)
        );

        AiProvider badIdeaProvider = new AiProvider() {
            private int callCount = 0;

            @Override
            public String providerId() {
                return "gemini";
            }

            @Override
            public String providerDisplayName() {
                return "GEMINI";
            }

            @Override
            public boolean isConfigured() {
                return true;
            }

            @Override
            public String modelName() {
                return "gemini-3.5-flash";
            }

            @Override
            public AiGenerationResult generate(AiGenerationCommand command) {
                callCount++;
                String json = switch (callCount) {
                    case 1 -> validManagerPlanJson();
                    case 2 -> validResearchJson();
                    // Only 1 concept (< 3 minimum) violates IdeaOutput validation
                    case 3 -> """
                            {
                              "selectionRationale": "Only one idea returned.",
                              "recommendedConceptIndex": 0,
                              "concepts": [
                                {
                                  "workingTitle": "Single Idea",
                                  "viewerPromise": "Learn basics",
                                  "uniqueAngle": "Practical demo",
                                  "formatFit": "Explainer",
                                  "outlineBeats": ["Intro", "Demo"]
                                }
                              ]
                            }
                            """;
                    default -> throw new IllegalStateException("Script agent must not run after Idea failure");
                };
                return new AiGenerationResult(json, "GEMINI", "gemini-3.5-flash", Instant.now());
            }
        };

        AgentOrchestratorService orchestrator = buildOrchestrator(badIdeaProvider, Runnable::run);

        AgentRunResponse started = orchestrator.startRun(
                project.getId(),
                new StartAgentRunRequest(AgentWorkflowMode.FULL_PIPELINE, "Handle validation failure cleanly", null)
        );

        AgentRunResponse failed = persistenceService.getRunDetail(project.getId(), started.id());
        assertEquals(AgentRunStatus.FAILED, failed.status());
        assertEquals(4, failed.steps().size());
        assertEquals(AgentStepStatus.COMPLETED, failed.steps().get(0).status());
        assertEquals(AgentStepStatus.COMPLETED, failed.steps().get(1).status());
        assertNotNull(failed.steps().get(1).output());
        assertEquals(AgentStepStatus.FAILED, failed.steps().get(2).status());
        assertTrue(failed.steps().get(2).errorMessage().contains("between 3 and 5"));
        assertEquals(AgentStepStatus.SKIPPED, failed.steps().get(3).status());
    }

    @Test
    void cancellationWhileWaitingOnProviderStopsRunCleanlyAndPreservesEarlierSteps() throws Exception {
        Project project = projectRepository.saveAndFlush(
                new Project("Cancellable Video", "Tech", "Tutorial", null, ProjectStatus.IDEA)
        );

        CountDownLatch insideIdeaAgent = new CountDownLatch(1);
        CountDownLatch releaseIdeaAgent = new CountDownLatch(1);
        AtomicBoolean scriptInvoked = new AtomicBoolean(false);

        AiProvider slowProvider = new AiProvider() {
            private int callCount = 0;

            @Override
            public String providerId() {
                return "gemini";
            }

            @Override
            public String providerDisplayName() {
                return "GEMINI";
            }

            @Override
            public boolean isConfigured() {
                return true;
            }

            @Override
            public String modelName() {
                return "gemini-3.5-flash";
            }

            @Override
            public AiGenerationResult generate(AiGenerationCommand command) {
                callCount++;
                if (callCount == 1) {
                    return new AiGenerationResult(validManagerPlanJson(), "GEMINI", "gemini-3.5-flash", Instant.now());
                }
                if (callCount == 2) {
                    return new AiGenerationResult(validResearchJson(), "GEMINI", "gemini-3.5-flash", Instant.now());
                }
                if (callCount == 3) {
                    insideIdeaAgent.countDown();
                    try {
                        releaseIdeaAgent.await(3, TimeUnit.SECONDS);
                    } catch (InterruptedException ignored) {
                        // Expected when cancelRun interrupts waiting thread
                    }
                    return new AiGenerationResult(validIdeaJson(), "GEMINI", "gemini-3.5-flash", Instant.now());
                }
                scriptInvoked.set(true);
                return new AiGenerationResult(validScriptJson(), "GEMINI", "gemini-3.5-flash", Instant.now());
            }
        };

        TaskExecutor asyncExecutor = task -> Thread.ofVirtual().start(task);
        AgentOrchestratorService orchestrator = buildOrchestrator(slowProvider, asyncExecutor);

        AgentRunResponse started = orchestrator.startRun(
                project.getId(),
                new StartAgentRunRequest(AgentWorkflowMode.FULL_PIPELINE, "Test mid-flight cancellation", null)
        );

        assertTrue(insideIdeaAgent.await(5, TimeUnit.SECONDS));
        orchestrator.cancelRun(project.getId(), started.id());
        releaseIdeaAgent.countDown();

        AgentRunResponse finalState = waitForTerminalState(project.getId(), started.id());
        assertEquals(AgentRunStatus.CANCELLED, finalState.status());
        assertTrue(finalState.cancelRequested());
        assertFalse(scriptInvoked.get());

        assertEquals(AgentStepStatus.COMPLETED, finalState.steps().get(0).status());
        assertEquals(AgentStepStatus.COMPLETED, finalState.steps().get(1).status());
        assertEquals(AgentStepStatus.CANCELLED, finalState.steps().get(2).status());
        assertEquals(AgentStepStatus.CANCELLED, finalState.steps().get(3).status());
    }

    @Test
    void executorRejectionMarksPendingRunAsFailedImmediately() {
        Project project = projectRepository.saveAndFlush(
                new Project("Executor Saturation", "AI", "Tutorial", null, ProjectStatus.IDEA)
        );

        AiProvider stubProvider = mock(AiProvider.class);
        when(stubProvider.providerId()).thenReturn("gemini");
        when(stubProvider.providerDisplayName()).thenReturn("GEMINI");
        when(stubProvider.isConfigured()).thenReturn(true);
        when(stubProvider.modelName()).thenReturn("gemini-3.5-flash");

        TaskExecutor rejectingExecutor = task -> {
            throw new TaskRejectedException("Queue saturated");
        };

        AgentOrchestratorService orchestrator = buildOrchestrator(stubProvider, rejectingExecutor);

        AgentRunResponse started = orchestrator.startRun(
                project.getId(),
                new StartAgentRunRequest(AgentWorkflowMode.RESEARCH_ONLY, "Trigger executor rejection", null)
        );

        AgentRunResponse reloaded = persistenceService.getRunDetail(project.getId(), started.id());
        assertEquals(AgentRunStatus.FAILED, reloaded.status());
        assertTrue(reloaded.errorMessage().contains("capacity"));
    }

    private AgentRunResponse waitForTerminalState(Long projectId, Long runId) throws InterruptedException {
        long deadline = System.currentTimeMillis() + 5000L;
        while (System.currentTimeMillis() < deadline) {
            AgentRunResponse current = persistenceService.getRunDetail(projectId, runId);
            if (current.status().isTerminal()) {
                return current;
            }
            Thread.sleep(50L);
        }
        return persistenceService.getRunDetail(projectId, runId);
    }

    static String validManagerPlanJson() {
        return """
                {
                  "interpretedGoal": "Create a practical developer breakdown of Java 25 virtual threads.",
                  "targetAudience": "Intermediate Java backend developers",
                  "creativeDirection": "Start with real throughput bottlenecks before showing structured concurrency.",
                  "steps": [
                    {
                      "agentRole": "RESEARCH",
                      "stepObjective": "Gather viewer questions, pinning issues, and verification checklist.",
                      "focusNotes": "Highlight synchronization caveats cleanly."
                    },
                    {
                      "agentRole": "IDEA",
                      "stepObjective": "Propose 3 concrete video concepts from research.",
                      "focusNotes": "Favor demo-driven framing."
                    },
                    {
                      "agentRole": "SCRIPT",
                      "stepObjective": "Draft a complete 6-section tutorial script.",
                      "focusNotes": "Keep hook under 30 seconds."
                    }
                  ]
                }
                """;
    }

    static String validResearchJson() {
        return """
                {
                  "targetAudience": "Spring Boot engineers migrating from thread pools",
                  "coreProblemStatement": "Many developers confuse virtual threads with CPU parallelism.",
                  "audienceQuestions": [
                    "When do virtual threads block carrier threads?",
                    "Do we still need Hikari connection pool sizing?"
                  ],
                  "contentAngles": [
                    "Pinning under synchronized blocks vs ReentrantLock",
                    "Measuring database pool saturation accurately"
                  ],
                  "keyTalkingPoints": [
                    "I/O-bound vs CPU-bound workloads",
                    "Carrier thread scheduling basics",
                    "Observing thread dumps cleanly"
                  ],
                  "commonMisconceptions": [
                    "Virtual threads speed up CPU loops"
                  ],
                  "claimsToVerify": [
                    "Check synchronized pinning behavior in JDK 24/25 release notes before filming"
                  ]
                }
                """;
    }

    static String validIdeaJson() {
        return """
                {
                  "selectionRationale": "Combines misconception busting with a concrete database pool demo.",
                  "recommendedConceptIndex": 1,
                  "concepts": [
                    {
                      "workingTitle": "Java Virtual Threads Explained Simply",
                      "viewerPromise": "Understand virtual threads in 8 minutes",
                      "uniqueAngle": "Visual analogy of carrier lanes",
                      "formatFit": "Fast whiteboard explainer",
                      "outlineBeats": ["Hook", "Mental model", "Summary"]
                    },
                    {
                      "workingTitle": "Virtual Threads Without Myths",
                      "viewerPromise": "Avoid the #1 database bottleneck when enabling virtual threads",
                      "uniqueAngle": "Live benchmark of Hikari pool limits vs thread scheduling",
                      "formatFit": "Code-first engineering deep dive",
                      "outlineBeats": ["The outage hook", "Why I/O waits shrink", "DB pool trap", "Fix & summary"]
                    },
                    {
                      "workingTitle": "Why Your Thread Pool Config Is Outdated",
                      "viewerPromise": "Modernize Spring Boot concurrency cleanly",
                      "uniqueAngle": "Before-and-after application.properties diff",
                      "formatFit": "Practical refactor walkthrough",
                      "outlineBeats": ["Legacy config", "Virtual switch", "Verification"]
                    }
                  ]
                }
                """;
    }

    static String validScriptJson() {
        return """
                {
                  "title": "Virtual Threads Without Myths (JDK 25 Deep Dive)",
                  "hook": "Flipping virtual threads to true just made our Spring app stall harder—here is why.",
                  "introduction": "Virtual threads solve blocking wait states, not downstream connection pool limits.",
                  "mainContent": "Let us walk through carrier threads, blocking I/O, synchronized caveats, and sizing.",
                  "conclusion": "Pair virtual threads with right-sized connection pools and observability.",
                  "callToAction": "Open CreatorOS Studio to adapt this structure to your channel benchmark.",
                  "productionNotes": "Verify exact JEP 491 details against JDK 25 notes."
                }
                """;
    }
}
