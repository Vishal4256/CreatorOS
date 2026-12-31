package com.creatoros.agent;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.nullValue;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.creatoros.ai.AiGenerationCommand;
import com.creatoros.ai.AiGenerationResult;
import com.creatoros.ai.GeminiAiProvider;
import com.creatoros.packaging.VideoPackageRepository;
import com.creatoros.project.Project;
import com.creatoros.project.ProjectRepository;
import com.creatoros.project.ProjectStatus;
import com.creatoros.script.Script;
import com.creatoros.script.ScriptRepository;
import java.time.Instant;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
class AgentOrchestration4bIntegrationTest {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private ProjectRepository projectRepository;

    @Autowired
    private ScriptRepository scriptRepository;

    @Autowired
    private AgentRunRepository agentRunRepository;

    @Autowired
    private AgentStepRepository agentStepRepository;

    @Autowired
    private VideoPackageRepository videoPackageRepository;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private GeminiAiProvider geminiAiProvider;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        cleanDatabase();
        when(geminiAiProvider.providerId()).thenReturn("gemini");
        when(geminiAiProvider.providerDisplayName()).thenReturn("GEMINI");
        when(geminiAiProvider.modelName()).thenReturn("gemini-3.5-flash");
        when(geminiAiProvider.isConfigured()).thenReturn(true);
    }

    @AfterEach
    void tearDown() {
        cleanDatabase();
    }

    private void cleanDatabase() {
        videoPackageRepository.deleteAll();
        agentStepRepository.deleteAll();
        agentRunRepository.deleteAll();
        scriptRepository.deleteAll();
        projectRepository.deleteAll();
    }

    @Test
    void completePackageExecutesEightStepsChainsContextAndImportsSelectivelyIntoVideoPackage() throws Exception {
        Project project = projectRepository.saveAndFlush(
                new Project("Java 25 Virtual Threads", "Engineering", "Deep Dive", "Real pool focus", ProjectStatus.IDEA)
        );
        Project otherProject = projectRepository.saveAndFlush(
                new Project("Unrelated Project", "Tech", "Short", null, ProjectStatus.IDEA)
        );
        Script existingManualScript = scriptRepository.saveAndFlush(
                new Script(project, "Manual Baseline Script", "Original manual hook", "Intro", "Main", "End", "CTA")
        );

        List<String> capturedUserInputs = new CopyOnWriteArrayList<>();
        AtomicInteger callIndex = new AtomicInteger(0);
        when(geminiAiProvider.generate(any(AiGenerationCommand.class))).thenAnswer(inv -> {
            AiGenerationCommand cmd = inv.getArgument(0);
            capturedUserInputs.add(cmd.userInput());
            int step = callIndex.incrementAndGet();
            String json = switch (step) {
                case 1 -> managerPlanForCompletePackageJson();
                case 2 -> AgentOrchestratorServiceTest.validResearchJson();
                case 3 -> AgentOrchestratorServiceTest.validIdeaJson();
                case 4 -> AgentOrchestratorServiceTest.validScriptJson();
                case 5 -> validHookOutputJson();
                case 6 -> validTitleOutputJson();
                case 7 -> validSeoOutputJson();
                default -> validThumbnailOutputJson();
            };
            return new AiGenerationResult(json, "GEMINI", "gemini-3.5-flash", Instant.now());
        });

        String acceptedBody = mockMvc.perform(post("/api/projects/{projectId}/agent-runs", project.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "workflowMode": "COMPLETE_PACKAGE",
                                  "goal": "Create full video package for Java 25 virtual threads"
                                }
                                """))
                .andExpect(status().isAccepted())
                .andReturn()
                .getResponse()
                .getContentAsString();

        Long runId = objectMapper.readTree(acceptedBody).get("id").asLong();
        JsonNode completedRun = pollUntilTerminal(project.getId(), runId);
        assertEquals("COMPLETED", completedRun.get("status").asString(""));
        assertEquals(8, completedRun.get("steps").size());

        List<String> actualRoles = List.of(
                completedRun.get("steps").get(0).get("agentRole").asString(""),
                completedRun.get("steps").get(1).get("agentRole").asString(""),
                completedRun.get("steps").get(2).get("agentRole").asString(""),
                completedRun.get("steps").get(3).get("agentRole").asString(""),
                completedRun.get("steps").get(4).get("agentRole").asString(""),
                completedRun.get("steps").get(5).get("agentRole").asString(""),
                completedRun.get("steps").get(6).get("agentRole").asString(""),
                completedRun.get("steps").get(7).get("agentRole").asString("")
        );
        assertEquals(
                List.of("MANAGER", "RESEARCH", "IDEA", "SCRIPT", "HOOK", "TITLE", "SEO", "THUMBNAIL"),
                actualRoles
        );

        // Verify downstream context chaining across 8 calls
        assertEquals(8, capturedUserInputs.size());
        assertTrue(capturedUserInputs.get(4).contains("<script_draft>"));
        assertTrue(capturedUserInputs.get(5).contains("<script_draft>"));
        assertTrue(capturedUserInputs.get(5).contains("<hook_context>"));
        assertTrue(capturedUserInputs.get(6).contains("<script_draft>"));
        assertTrue(capturedUserInputs.get(6).contains("<title_options>"));
        assertTrue(capturedUserInputs.get(7).contains("<selected_idea>"));
        assertTrue(capturedUserInputs.get(7).contains("<title_options>"));

        // Invalid selections & cross-project isolation before import
        mockMvc.perform(post("/api/projects/{projectId}/agent-runs/{runId}/save-to-package",
                        otherProject.getId(), runId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"titleOptionIndex\": 0}"))
                .andExpect(status().isNotFound());

        mockMvc.perform(post("/api/projects/{projectId}/agent-runs/{runId}/save-to-package",
                        project.getId(), runId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"titleOptionIndex\": 9}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title", is("Invalid Title Selection")));

        mockMvc.perform(post("/api/projects/{projectId}/agent-runs/{runId}/save-to-package",
                        project.getId(), runId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"hookVariationIndex\": 9}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title", is("Invalid Hook Selection")));

        mockMvc.perform(post("/api/projects/{projectId}/agent-runs/{runId}/save-to-package",
                        project.getId(), runId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"thumbnailConceptIndex\": 9}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title", is("Invalid Thumbnail Selection")));

        // Partial import 1: save ONLY selected Hook #1 and Title #0 (initial VideoPackage creation)
        mockMvc.perform(post("/api/projects/{projectId}/agent-runs/{runId}/save-to-package",
                        project.getId(), runId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "hookVariationIndex": 1,
                                  "titleOptionIndex": 0
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.exists", is(true)))
                .andExpect(jsonPath("$.version", is(0)))
                .andExpect(jsonPath("$.sourceRunId", is(runId.intValue())))
                .andExpect(jsonPath("$.linkedScriptId", nullValue()))
                .andExpect(jsonPath("$.selectedTitle", is("Java Virtual Threads vs HikariCP")))
                .andExpect(jsonPath("$.selectedHook", is("Virtual threads are cheap; your database connections are not.")))
                .andExpect(jsonPath("$.seoDescription", nullValue()))
                .andExpect(jsonPath("$.thumbnailOverlayText", nullValue()));

        // Partial import 2: save SEO + Thumbnail #1 + explicit linkedScriptId using version 0
        // Must preserve previously saved selectedTitle & selectedHook!
        mockMvc.perform(post("/api/projects/{projectId}/agent-runs/{runId}/save-to-package",
                        project.getId(), runId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "expectedPackageVersion": 0,
                                  "linkedScriptId": %d,
                                  "importSeo": true,
                                  "thumbnailConceptIndex": 1
                                }
                                """.formatted(existingManualScript.getId())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version", is(1)))
                .andExpect(jsonPath("$.linkedScriptId", is(existingManualScript.getId().intValue())))
                .andExpect(jsonPath("$.linkedScriptTitle", is("Manual Baseline Script")))
                .andExpect(jsonPath("$.selectedTitle", is("Java Virtual Threads vs HikariCP")))
                .andExpect(jsonPath("$.selectedHook", is("Virtual threads are cheap; your database connections are not.")))
                .andExpect(jsonPath("$.seoKeywords", hasSize(4)))
                .andExpect(jsonPath("$.seoHashtags", contains("#Java25", "#SpringBoot", "#Backend")))
                .andExpect(jsonPath("$.thumbnailConceptName", is("Config Switch Split")))
                .andExpect(jsonPath("$.thumbnailOverlayText", is("ONE FLAG")));

        // Stale package version triggers 409 Conflict
        mockMvc.perform(post("/api/projects/{projectId}/agent-runs/{runId}/save-to-package",
                        project.getId(), runId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "expectedPackageVersion": 0,
                                  "titleOptionIndex": 1
                                }
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.title", is("Edit Conflict")))
                .andExpect(jsonPath("$.currentVersion", is(1)));

        // Existing manual script was NEVER silently modified
        Script reloadedScript = scriptRepository.findById(existingManualScript.getId()).orElseThrow();
        assertEquals("Manual Baseline Script", reloadedScript.getTitle());
        assertEquals("Original manual hook", reloadedScript.getHook());
        assertEquals(0L, reloadedScript.getVersion());
    }

    @Test
    void packagingSuiteUsesExistingSavedScriptWithoutRunningCoreStages() throws Exception {
        Project project = projectRepository.saveAndFlush(
                new Project("Existing Script Package", "Backend", "Tutorial", null, ProjectStatus.SCRIPTING)
        );
        Script savedScript = scriptRepository.saveAndFlush(
                new Script(
                        project,
                        "Spring Boot Query Tuning",
                        "Why does one endpoint fire 400 SQL queries?",
                        "Intro text",
                        "Main teaching beats on N+1 query fixes.",
                        "Wrap up",
                        "Check repo"
                )
        );

        // Reject PACKAGING_SUITE when no targetScriptId is supplied
        mockMvc.perform(post("/api/projects/{projectId}/agent-runs", project.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "workflowMode": "PACKAGING_SUITE",
                                  "goal": "Create packaging for existing script"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title", is("Script Selection Required")));

        List<String> capturedInputs = new CopyOnWriteArrayList<>();
        AtomicInteger callIndex = new AtomicInteger(0);
        when(geminiAiProvider.generate(any(AiGenerationCommand.class))).thenAnswer(inv -> {
            AiGenerationCommand cmd = inv.getArgument(0);
            capturedInputs.add(cmd.userInput());
            int step = callIndex.incrementAndGet();
            String json = switch (step) {
                case 1 -> managerPlanForPackagingSuiteJson();
                case 2 -> validHookOutputJson();
                case 3 -> validTitleOutputJson();
                case 4 -> validSeoOutputJson();
                default -> validThumbnailOutputJson();
            };
            return new AiGenerationResult(json, "GEMINI", "gemini-3.5-flash", Instant.now());
        });

        String acceptedBody = mockMvc.perform(post("/api/projects/{projectId}/agent-runs", project.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "workflowMode": "PACKAGING_SUITE",
                                  "goal": "Optimize packaging without rewriting script",
                                  "targetScriptId": %d,
                                  "hookTaskMode": "AUTO"
                                }
                                """.formatted(savedScript.getId())))
                .andExpect(status().isAccepted())
                .andReturn()
                .getResponse()
                .getContentAsString();

        Long runId = objectMapper.readTree(acceptedBody).get("id").asLong();
        JsonNode completed = pollUntilTerminal(project.getId(), runId);
        assertEquals("COMPLETED", completed.get("status").asString(""));
        assertEquals(5, completed.get("steps").size());
        assertEquals("MANAGER", completed.get("steps").get(0).get("agentRole").asString(""));
        assertEquals("HOOK", completed.get("steps").get(1).get("agentRole").asString(""));
        assertEquals("TITLE", completed.get("steps").get(2).get("agentRole").asString(""));
        assertEquals("SEO", completed.get("steps").get(3).get("agentRole").asString(""));
        assertEquals("THUMBNAIL", completed.get("steps").get(4).get("agentRole").asString(""));

        // Research, Idea, Script never ran, and existing script was injected into downstream prompts
        assertEquals(5, capturedInputs.size());
        assertTrue(capturedInputs.get(1).contains("Why does one endpoint fire 400 SQL queries?"));
        assertTrue(capturedInputs.get(1).contains("<existing_hook>"));
        assertTrue(capturedInputs.get(3).contains("Spring Boot Query Tuning"));
    }

    @Test
    void executesAllFourStandaloneWorkflowsAndValidatesHookImproveContentAtLaunch() throws Exception {
        Project project = projectRepository.saveAndFlush(
                new Project("Standalone Modes", "AI", "Explainer", null, ProjectStatus.IDEA)
        );

        // HOOK_OPTIMIZER with IMPROVE and blank hook rejects fast before calling Gemini
        mockMvc.perform(post("/api/projects/{projectId}/agent-runs", project.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "workflowMode": "HOOK_OPTIMIZER",
                                  "goal": "Improve my hook",
                                  "hookTaskMode": "IMPROVE",
                                  "existingHook": "   "
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title", is("Hook Content Required")));

        runAndAssertSingleSpecialist(
                project.getId(),
                AgentWorkflowMode.HOOK_OPTIMIZER,
                "{\"workflowMode\":\"HOOK_OPTIMIZER\",\"goal\":\"Improve hook\",\"hookTaskMode\":\"IMPROVE\",\"existingHook\":\"Here is my draft hook\",\"preferredStyle\":\"CONTRARIAN\"}",
                AgentRole.HOOK,
                validHookOutputJson()
        );
        runAndAssertSingleSpecialist(
                project.getId(),
                AgentWorkflowMode.TITLE_WORKSHOP,
                "{\"workflowMode\":\"TITLE_WORKSHOP\",\"goal\":\"Brainstorm clear titles\"}",
                AgentRole.TITLE,
                validTitleOutputJson()
        );
        runAndAssertSingleSpecialist(
                project.getId(),
                AgentWorkflowMode.SEO_METADATA,
                "{\"workflowMode\":\"SEO_METADATA\",\"goal\":\"Generate honest SEO metadata\"}",
                AgentRole.SEO,
                validSeoOutputJson()
        );
        runAndAssertSingleSpecialist(
                project.getId(),
                AgentWorkflowMode.THUMBNAIL_CONCEPTS,
                "{\"workflowMode\":\"THUMBNAIL_CONCEPTS\",\"goal\":\"Create 3 thumbnail concepts\"}",
                AgentRole.THUMBNAIL,
                validThumbnailOutputJson()
        );
    }

    @Test
    void partialFailurePreservesCompletedStepsMarksSkippedAndRejectsImport() throws Exception {
        Project project = projectRepository.saveAndFlush(
                new Project("Partial Failure Package", "Engineering", "Tutorial", null, ProjectStatus.SCRIPTING)
        );
        Script script = scriptRepository.saveAndFlush(
                new Script(project, "Partial Test Script", "Hook line", "Intro", "Main", "End", "CTA")
        );

        AtomicInteger callIndex = new AtomicInteger(0);
        when(geminiAiProvider.generate(any(AiGenerationCommand.class))).thenAnswer(inv -> {
            int step = callIndex.incrementAndGet();
            String json = switch (step) {
                case 1 -> managerPlanForPackagingSuiteJson();
                case 2 -> validHookOutputJson();
                case 3 -> validTitleOutputJson();
                // SEO fails with invalid hashtag syntax
                case 4 -> """
                        {
                          "description":"Valid description",
                          "keywords":["k1","k2","k3","k4"],
                          "tags":["t1","t2","t3","t4","t5"],
                          "hashtags":["InvalidNoHash","#Ok"],
                          "suggestedSectionTopics":["s1","s2","s3"],
                          "metadataRationale":"Valid",
                          "telemetryNotice":"Notice"
                        }
                        """;
                default -> throw new IllegalStateException("THUMBNAIL must not run after SEO failure");
            };
            return new AiGenerationResult(json, "GEMINI", "gemini-3.5-flash", Instant.now());
        });

        String acceptedBody = mockMvc.perform(post("/api/projects/{projectId}/agent-runs", project.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "workflowMode": "PACKAGING_SUITE",
                                  "goal": "Package video",
                                  "targetScriptId": %d
                                }
                                """.formatted(script.getId())))
                .andExpect(status().isAccepted())
                .andReturn()
                .getResponse()
                .getContentAsString();

        Long runId = objectMapper.readTree(acceptedBody).get("id").asLong();
        JsonNode failedRun = pollUntilTerminal(project.getId(), runId);
        assertEquals("FAILED", failedRun.get("status").asString(""));
        assertEquals("COMPLETED", failedRun.get("steps").get(0).get("status").asString(""));
        assertEquals("COMPLETED", failedRun.get("steps").get(1).get("status").asString(""));
        assertEquals("COMPLETED", failedRun.get("steps").get(2).get("status").asString(""));
        assertNotNull(failedRun.get("steps").get(2).get("output"));
        assertEquals("FAILED", failedRun.get("steps").get(3).get("status").asString(""));
        assertEquals("SKIPPED", failedRun.get("steps").get(4).get("status").asString(""));

        // Unfinished/failed runs cannot be imported via save-to-package
        mockMvc.perform(post("/api/projects/{projectId}/agent-runs/{runId}/save-to-package",
                        project.getId(), runId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"titleOptionIndex\": 0}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title", is("Agent Run Not Completed")));
    }

    @Test
    void cancellationMidPackagingChainStopsRemainingSpecialistsAndPreservesCompletedSteps() throws Exception {
        Project project = projectRepository.saveAndFlush(
                new Project("Cancelled Packaging", "Tech", "Tutorial", null, ProjectStatus.SCRIPTING)
        );
        Script script = scriptRepository.saveAndFlush(
                new Script(project, "Cancel Script", "Hook", "Intro", "Main", "End", "CTA")
        );

        CountDownLatch insideTitleAgent = new CountDownLatch(1);
        CountDownLatch releaseTitleAgent = new CountDownLatch(1);
        AtomicInteger callIndex = new AtomicInteger(0);

        when(geminiAiProvider.generate(any(AiGenerationCommand.class))).thenAnswer(inv -> {
            int step = callIndex.incrementAndGet();
            if (step == 1) {
                return new AiGenerationResult(managerPlanForPackagingSuiteJson(), "GEMINI", "gemini-3.5-flash", Instant.now());
            }
            if (step == 2) {
                return new AiGenerationResult(validHookOutputJson(), "GEMINI", "gemini-3.5-flash", Instant.now());
            }
            if (step == 3) {
                insideTitleAgent.countDown();
                try {
                    releaseTitleAgent.await(3, TimeUnit.SECONDS);
                } catch (InterruptedException ignored) {
                    // Expected on cancellation
                }
                return new AiGenerationResult(validTitleOutputJson(), "GEMINI", "gemini-3.5-flash", Instant.now());
            }
            throw new IllegalStateException("SEO/Thumbnail must not execute after cancel");
        });

        try {
            String accepted = mockMvc.perform(post("/api/projects/{projectId}/agent-runs", project.getId())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {
                                      "workflowMode": "PACKAGING_SUITE",
                                      "goal": "Packaging cancellation test",
                                      "targetScriptId": %d
                                    }
                                    """.formatted(script.getId())))
                    .andExpect(status().isAccepted())
                    .andReturn()
                    .getResponse()
                    .getContentAsString();

            Long runId = objectMapper.readTree(accepted).get("id").asLong();
            assertTrue(insideTitleAgent.await(5, TimeUnit.SECONDS));

            mockMvc.perform(post("/api/projects/{projectId}/agent-runs/{runId}/cancel",
                            project.getId(), runId))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.cancelRequested", is(true)));

            releaseTitleAgent.countDown();
            JsonNode terminal = pollUntilTerminal(project.getId(), runId);
            assertEquals("CANCELLED", terminal.get("status").asString(""));
            assertEquals("COMPLETED", terminal.get("steps").get(0).get("status").asString(""));
            assertEquals("COMPLETED", terminal.get("steps").get(1).get("status").asString(""));
            assertEquals("CANCELLED", terminal.get("steps").get(2).get("status").asString(""));
            assertEquals("CANCELLED", terminal.get("steps").get(3).get("status").asString(""));
            assertEquals("CANCELLED", terminal.get("steps").get(4).get("status").asString(""));
            assertFalse(callIndex.get() > 3);
        } finally {
            releaseTitleAgent.countDown();
        }
    }

    private void runAndAssertSingleSpecialist(
            Long projectId,
            AgentWorkflowMode mode,
            String payloadJson,
            AgentRole specialistRole,
            String specialistJson
    ) throws Exception {
        AtomicInteger call = new AtomicInteger(0);
        String managerPlan = """
                {
                  "interpretedGoal": "Run standalone %s workflow.",
                  "targetAudience": "Developers",
                  "creativeDirection": "Concise practical output",
                  "steps": [
                    { "agentRole": "%s", "stepObjective": "Execute specialist task", "focusNotes": "" }
                  ]
                }
                """.formatted(mode.name(), specialistRole.name());

        when(geminiAiProvider.generate(any(AiGenerationCommand.class))).thenAnswer(inv -> {
            int n = call.incrementAndGet();
            String json = n == 1 ? managerPlan : specialistJson;
            return new AiGenerationResult(json, "GEMINI", "gemini-3.5-flash", Instant.now());
        });

        String accepted = mockMvc.perform(post("/api/projects/{projectId}/agent-runs", projectId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payloadJson))
                .andExpect(status().isAccepted())
                .andReturn()
                .getResponse()
                .getContentAsString();

        Long runId = objectMapper.readTree(accepted).get("id").asLong();
        JsonNode completed = pollUntilTerminal(projectId, runId);
        assertEquals("COMPLETED", completed.get("status").asString(""));
        assertEquals(2, completed.get("steps").size());
        assertEquals("MANAGER", completed.get("steps").get(0).get("agentRole").asString(""));
        assertEquals(specialistRole.name(), completed.get("steps").get(1).get("agentRole").asString(""));
        assertEquals("COMPLETED", completed.get("steps").get(1).get("status").asString(""));
    }

    private JsonNode pollUntilTerminal(Long projectId, Long runId) throws Exception {
        long deadline = System.currentTimeMillis() + 5000L;
        while (System.currentTimeMillis() < deadline) {
            String body = mockMvc.perform(get("/api/projects/{projectId}/agent-runs/{runId}", projectId, runId))
                    .andExpect(status().isOk())
                    .andReturn()
                    .getResponse()
                    .getContentAsString();
            JsonNode node = objectMapper.readTree(body);
            String status = node.get("status").asString("");
            if ("COMPLETED".equals(status) || "FAILED".equals(status) || "CANCELLED".equals(status)) {
                return node;
            }
            Thread.sleep(50L);
        }
        String body = mockMvc.perform(get("/api/projects/{projectId}/agent-runs/{runId}", projectId, runId))
                .andReturn()
                .getResponse()
                .getContentAsString();
        return objectMapper.readTree(body);
    }

    private static String managerPlanForCompletePackageJson() {
        return """
                {
                  "interpretedGoal": "Coordinate complete 8-agent video package for Java 25 virtual threads.",
                  "targetAudience": "Spring Boot developers",
                  "creativeDirection": "Concrete production trade-offs",
                  "steps": [
                    { "agentRole": "RESEARCH", "stepObjective": "Research audience pitfalls", "focusNotes": "" },
                    { "agentRole": "IDEA", "stepObjective": "Generate 3-5 concepts", "focusNotes": "" },
                    { "agentRole": "SCRIPT", "stepObjective": "Write 6-section script", "focusNotes": "" },
                    { "agentRole": "HOOK", "stepObjective": "Create 3-5 opening hooks", "focusNotes": "" },
                    { "agentRole": "TITLE", "stepObjective": "Propose 4-6 titles", "focusNotes": "" },
                    { "agentRole": "SEO", "stepObjective": "Generate SEO metadata", "focusNotes": "" },
                    { "agentRole": "THUMBNAIL", "stepObjective": "Design thumbnail concepts & prompts", "focusNotes": "" }
                  ]
                }
                """;
    }

    private static String managerPlanForPackagingSuiteJson() {
        return """
                {
                  "interpretedGoal": "Create Hook, Title, SEO, and Thumbnail package for saved script.",
                  "targetAudience": "Backend developers",
                  "creativeDirection": "Aligned to existing script beats",
                  "steps": [
                    { "agentRole": "HOOK", "stepObjective": "Generate and polish hooks", "focusNotes": "" },
                    { "agentRole": "TITLE", "stepObjective": "Draft clear title options", "focusNotes": "" },
                    { "agentRole": "SEO", "stepObjective": "Build metadata from script", "focusNotes": "" },
                    { "agentRole": "THUMBNAIL", "stepObjective": "Design thumbnail prompts", "focusNotes": "" }
                  ]
                }
                """;
    }

    private static String validHookOutputJson() {
        return """
                {
                  "existingHookImproved": "Enabling virtual threads doubled our latency—until we resized the DB pool.",
                  "improvementNotes": "Highlighted immediate root cause earlier.",
                  "recommendedIndex": 1,
                  "variations": [
                    {
                      "style": "PROBLEM_STAKES",
                      "hookText": "Turning on virtual threads stalled our checkout API in under five minutes.",
                      "openingVisualCue": "Hikari pool timeout stacktrace flash",
                      "retentionRationale": "Real production stake engages engineers immediately."
                    },
                    {
                      "style": "CONTRARIAN",
                      "hookText": "Virtual threads are cheap; your database connections are not.",
                      "openingVisualCue": "Split thread count vs pool limit meter",
                      "retentionRationale": "Memorable contrast clarifies misconception."
                    },
                    {
                      "style": "CURIOSITY_GAP",
                      "hookText": "One config number silently negates Java 25 virtual thread gains.",
                      "openingVisualCue": "Zoom into application.properties",
                      "retentionRationale": "Opens a technical curiosity loop."
                    }
                  ]
                }
                """;
    }

    private static String validTitleOutputJson() {
        return """
                {
                  "recommendedIndex": 0,
                  "selectionSummary": "Balances clear technical keywords with real bottleneck curiosity.",
                  "options": [
                    { "title": "Java Virtual Threads vs HikariCP", "approach": "SEARCH_DISCOVERY", "reasoning": "Clear searchable topic pairing." },
                    { "title": "Why Virtual Threads Stalled Our Spring API", "approach": "CURIOSITY", "reasoning": "Honest failure story framing." },
                    { "title": "Stop Guessing DB Pool Sizes on Java 25", "approach": "CONTRARIAN", "reasoning": "Calls out common sizing mistake." },
                    { "title": "Tuning Spring Boot Pools for Virtual Threads", "approach": "TUTORIAL_DIRECT", "reasoning": "Actionable guide promise." }
                  ]
                }
                """;
    }

    private static String validSeoOutputJson() {
        return """
                {
                  "description": "Deep dive on Java 25 virtual threads and database pool sizing in Spring Boot.",
                  "keywords": ["java 25 virtual threads", "hikaricp pool size", "spring boot concurrency", "carrier thread pinning"],
                  "tags": ["java 25", "virtual threads", "spring boot", "hikaricp", "backend"],
                  "hashtags": ["#Java25", "#SpringBoot", "#Backend"],
                  "suggestedSectionTopics": ["Why virtual threads block", "HikariCP pool limits", "Tuning checklist"],
                  "metadataRationale": "Derived directly from script topics without guessing volume.",
                  "telemetryNotice": "AI-suggested metadata from script context; search volume is unavailable."
                }
                """;
    }

    private static String validThumbnailOutputJson() {
        return """
                {
                  "recommendedIndex": 1,
                  "designNotes": "High-contrast dark background preserves clarity on small screens.",
                  "concepts": [
                    {
                      "conceptName": "Queue Bottleneck",
                      "overlayText": "POOL FULL",
                      "visualComposition": "Red queue gauge beside virtual thread lines.",
                      "colorAndTypographyDirection": "Charcoal backdrop, bold white header.",
                      "attentionRationale": "Shows bottleneck visually.",
                      "imageGenerationPrompt": "Dark tech diagram showing glowing red DB meter beside fast emerald streams, 16:9."
                    },
                    {
                      "conceptName": "Config Switch Split",
                      "overlayText": "ONE FLAG",
                      "visualComposition": "Glowing boolean switch over subtle lock icons.",
                      "colorAndTypographyDirection": "Indigo highlight with clean sans-serif text.",
                      "attentionRationale": "Pairs cleanly with title without repetition.",
                      "imageGenerationPrompt": "Minimalist glowing toggle switch on charcoal studio background, crisp glass locks, 16:9."
                    },
                    {
                      "conceptName": "Throughput Drop",
                      "overlayText": "FIX THIS",
                      "visualComposition": "Latency spike chart above blurred terminal lines.",
                      "colorAndTypographyDirection": "Crimson vs emerald contrast curves.",
                      "attentionRationale": "Directly signals troubleshooting walkthrough.",
                      "imageGenerationPrompt": "Sleek dark observability chart comparing flat baseline against spike curve, 16:9."
                    }
                  ]
                }
                """;
    }
}
