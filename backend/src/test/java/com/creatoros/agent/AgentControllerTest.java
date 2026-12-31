package com.creatoros.agent;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.notNullValue;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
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
class AgentControllerTest {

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
    void catalogReportsHonestUnconfiguredAndReadyStatesAndSeparatesPlannedAgents() throws Exception {
        when(geminiAiProvider.isConfigured()).thenReturn(false);

        mockMvc.perform(get("/api/agents"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.executionAvailable", is(false)))
                .andExpect(jsonPath("$.agents", hasSize(9)))
                .andExpect(jsonPath("$.workflows", hasSize(10)))
                .andExpect(jsonPath("$.agents[?(@.role=='MANAGER')].availability", hasItem("UNCONFIGURED")))
                .andExpect(jsonPath("$.agents[?(@.role=='HOOK')].availability", hasItem("UNCONFIGURED")))
                .andExpect(jsonPath("$.agents[?(@.role=='TITLE')].availability", hasItem("UNCONFIGURED")))
                .andExpect(jsonPath("$.agents[?(@.role=='SEO')].availability", hasItem("UNCONFIGURED")))
                .andExpect(jsonPath("$.agents[?(@.role=='THUMBNAIL')].availability", hasItem("UNCONFIGURED")))
                .andExpect(jsonPath("$.agents[?(@.role=='ANALYTICS')].availability", hasItem("REQUIRES_YOUTUBE_ANALYTICS")));

        when(geminiAiProvider.isConfigured()).thenReturn(true);

        mockMvc.perform(get("/api/agents"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.executionAvailable", is(true)))
                .andExpect(jsonPath("$.model", is("gemini-3.5-flash")))
                .andExpect(jsonPath("$.agents[?(@.role=='MANAGER')].availability", hasItem("READY")))
                .andExpect(jsonPath("$.agents[?(@.role=='RESEARCH')].availability", hasItem("READY")))
                .andExpect(jsonPath("$.agents[?(@.role=='IDEA')].availability", hasItem("READY")))
                .andExpect(jsonPath("$.agents[?(@.role=='SCRIPT')].availability", hasItem("READY")))
                .andExpect(jsonPath("$.agents[?(@.role=='HOOK')].availability", hasItem("READY")))
                .andExpect(jsonPath("$.agents[?(@.role=='TITLE')].availability", hasItem("READY")))
                .andExpect(jsonPath("$.agents[?(@.role=='SEO')].availability", hasItem("READY")))
                .andExpect(jsonPath("$.agents[?(@.role=='THUMBNAIL')].availability", hasItem("READY")))
                .andExpect(jsonPath("$.agents[?(@.role=='ANALYTICS')].availability", hasItem("REQUIRES_YOUTUBE_ANALYTICS")));
    }

    @Test
    void rejectsRunLaunchWhenProviderIsUnconfigured() throws Exception {
        Project project = projectRepository.saveAndFlush(
                new Project("Unconfigured Launch", "Tech", "Tutorial", null, ProjectStatus.IDEA)
        );
        when(geminiAiProvider.isConfigured()).thenReturn(false);

        mockMvc.perform(post("/api/projects/{projectId}/agent-runs", project.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "workflowMode": "FULL_PIPELINE",
                                  "goal": "Create full video plan"
                                }
                                """))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.title", is("AI Provider Not Configured")));
    }

    @Test
    void startsAsyncPipelineCompletesAndPromotesNewScriptWithoutOverwritingExisting() throws Exception {
        Project project = projectRepository.saveAndFlush(
                new Project("Spring Boot Agents", "Engineering", "Deep Dive", null, ProjectStatus.IDEA)
        );
        Script existingScript = scriptRepository.saveAndFlush(
                new Script(project, "Manual Draft", "My manual hook", "", "", "", "")
        );

        when(geminiAiProvider.isConfigured()).thenReturn(true);
        AtomicInteger callIndex = new AtomicInteger(0);
        when(geminiAiProvider.generate(any(AiGenerationCommand.class))).thenAnswer(inv -> {
            int call = callIndex.incrementAndGet();
            String json = switch (call) {
                case 1 -> AgentOrchestratorServiceTest.validManagerPlanJson();
                case 2 -> AgentOrchestratorServiceTest.validResearchJson();
                case 3 -> AgentOrchestratorServiceTest.validIdeaJson();
                default -> AgentOrchestratorServiceTest.validScriptJson();
            };
            return new AiGenerationResult(json, "GEMINI", "gemini-3.5-flash", Instant.now());
        });

        String acceptedBody = mockMvc.perform(post("/api/projects/{projectId}/agent-runs", project.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "workflowMode": "FULL_PIPELINE",
                                  "goal": "Build a Java 25 virtual threads video"
                                }
                                """))
                .andExpect(status().isAccepted())
                .andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.status", is("PENDING")))
                .andReturn()
                .getResponse()
                .getContentAsString();

        Long runId = objectMapper.readTree(acceptedBody).get("id").asLong();
        JsonNode completedRun = pollUntilTerminal(project.getId(), runId);
        assertEquals("COMPLETED", completedRun.get("status").asString(""));
        assertEquals(4, completedRun.get("steps").size());

        // SSE endpoint streams real persisted snapshot for project run
        mockMvc.perform(get("/api/projects/{projectId}/agent-runs/{runId}/events", project.getId(), runId))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", org.hamcrest.Matchers.containsString("text/event-stream")));

        // Promote Script Agent output into a brand new Studio script
        String promoteBody = mockMvc.perform(post("/api/projects/{projectId}/agent-runs/{runId}/apply-script",
                        project.getId(), runId))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.runId", is(runId.intValue())))
                .andExpect(jsonPath("$.script.id", notNullValue()))
                .andExpect(jsonPath("$.script.title", is("Virtual Threads Without Myths (JDK 25 Deep Dive)")))
                .andExpect(jsonPath("$.script.hook", org.hamcrest.Matchers.containsString("Spring app stall harder")))
                .andReturn()
                .getResponse()
                .getContentAsString();

        Long promotedScriptId = objectMapper.readTree(promoteBody).get("script").get("id").asLong();
        assertTrue(!promotedScriptId.equals(existingScript.getId()));

        // Existing script must remain untouched
        Script reloadedExisting = scriptRepository.findById(existingScript.getId()).orElseThrow();
        assertEquals("Manual Draft", reloadedExisting.getTitle());
        assertEquals("My manual hook", reloadedExisting.getHook());
        assertEquals(0L, reloadedExisting.getVersion());

        // Run records promoted script reference
        mockMvc.perform(get("/api/projects/{projectId}/agent-runs/{runId}", project.getId(), runId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.appliedScriptId", is(promotedScriptId.intValue())));
    }

    @Test
    void preventsDuplicateActiveRunsEnforcesProjectIsolationAndSupportsCancellation() throws Exception {
        Project projectA = projectRepository.saveAndFlush(
                new Project("Project A", "Tech", "Tutorial", null, ProjectStatus.IDEA)
        );
        Project projectB = projectRepository.saveAndFlush(
                new Project("Project B", "Tech", "Tutorial", null, ProjectStatus.IDEA)
        );

        when(geminiAiProvider.isConfigured()).thenReturn(true);
        CountDownLatch insideResearch = new CountDownLatch(1);
        CountDownLatch releaseResearch = new CountDownLatch(1);
        AtomicInteger callIndex = new AtomicInteger(0);

        when(geminiAiProvider.generate(any(AiGenerationCommand.class))).thenAnswer(inv -> {
            int call = callIndex.incrementAndGet();
            if (call == 1) {
                return new AiGenerationResult("""
                        {
                          "interpretedGoal": "Research only",
                          "targetAudience": "Devs",
                          "creativeDirection": "Concise",
                          "steps": [
                            { "agentRole": "RESEARCH", "stepObjective": "Research topic", "focusNotes": "" }
                          ]
                        }
                        """, "GEMINI", "gemini-3.5-flash", Instant.now());
            }
            insideResearch.countDown();
            try {
                releaseResearch.await(3, TimeUnit.SECONDS);
            } catch (InterruptedException ignored) {
                // Cancelled while waiting
            }
            return new AiGenerationResult(
                    AgentOrchestratorServiceTest.validResearchJson(),
                    "GEMINI",
                    "gemini-3.5-flash",
                    Instant.now()
            );
        });

        try {
            String accepted = mockMvc.perform(post("/api/projects/{projectId}/agent-runs", projectA.getId())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {
                                      "workflowMode": "RESEARCH_ONLY",
                                      "goal": "Analyze topic angles"
                                    }
                                    """))
                    .andExpect(status().isAccepted())
                    .andReturn()
                    .getResponse()
                    .getContentAsString();

            Long runId = objectMapper.readTree(accepted).get("id").asLong();
            assertTrue(insideResearch.await(5, TimeUnit.SECONDS));

            // Duplicate active run on same project + workflow must be rejected with 409 Conflict
            mockMvc.perform(post("/api/projects/{projectId}/agent-runs", projectA.getId())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {
                                      "workflowMode": "RESEARCH_ONLY",
                                      "goal": "Accidental duplicate submit"
                                    }
                                    """))
                    .andExpect(status().isConflict())
                    .andExpect(jsonPath("$.title", is("Edit Conflict")));

            // Cross-project access isolation must return 404
            mockMvc.perform(get("/api/projects/{projectId}/agent-runs/{runId}", projectB.getId(), runId))
                    .andExpect(status().isNotFound());
            mockMvc.perform(post("/api/projects/{projectId}/agent-runs/{runId}/cancel", projectB.getId(), runId))
                    .andExpect(status().isNotFound());
            mockMvc.perform(post("/api/projects/{projectId}/agent-runs/{runId}/apply-script",
                            projectB.getId(), runId))
                    .andExpect(status().isNotFound());

            // Cannot promote a run that has no completed Script Agent step
            mockMvc.perform(post("/api/projects/{projectId}/agent-runs/{runId}/apply-script",
                            projectA.getId(), runId))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.title", is("Script Draft Not Ready")));

            // Cancel active run cleanly
            mockMvc.perform(post("/api/projects/{projectId}/agent-runs/{runId}/cancel", projectA.getId(), runId))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.cancelRequested", is(true)));

            releaseResearch.countDown();
            JsonNode terminal = pollUntilTerminal(projectA.getId(), runId);
            assertEquals("CANCELLED", terminal.get("status").asString(""));
        } finally {
            releaseResearch.countDown();
        }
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
}
