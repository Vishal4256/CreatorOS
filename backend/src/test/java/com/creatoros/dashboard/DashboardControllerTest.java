package com.creatoros.dashboard;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.creatoros.agent.AgentRole;
import com.creatoros.agent.AgentRun;
import com.creatoros.agent.AgentRunRepository;
import com.creatoros.agent.AgentRunStatus;
import com.creatoros.agent.AgentStep;
import com.creatoros.agent.AgentStepRepository;
import com.creatoros.agent.AgentStepStatus;
import com.creatoros.agent.AgentWorkflowMode;
import com.creatoros.ai.AiProperties;
import com.creatoros.project.Project;
import com.creatoros.project.ProjectRepository;
import com.creatoros.project.ProjectStatus;
import com.creatoros.script.ScriptRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
class DashboardControllerTest {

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
    private AiProperties aiProperties;

    private MockMvc mockMvc;
    private String originalApiKey;

    @BeforeEach
    void setUp() {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(this.context).build();
        this.originalApiKey = aiProperties.getGemini().getApiKey();
        aiProperties.getGemini().setApiKey("");
        cleanDatabase();
    }

    @AfterEach
    void tearDown() {
        aiProperties.getGemini().setApiKey(originalApiKey != null ? originalApiKey : "");
        cleanDatabase();
    }

    private void cleanDatabase() {
        agentStepRepository.deleteAll();
        agentRunRepository.deleteAll();
        scriptRepository.deleteAll();
        projectRepository.deleteAll();
    }

    @Test
    void overviewReturnsZeroCountsAndUnavailableIntegrationsWhenDatabaseIsEmpty() throws Exception {
        mockMvc.perform(get("/api/dashboard/overview"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.workspaceScope", is("LOCAL_WORKSPACE")))
                .andExpect(jsonPath("$.totalProjects", is(0)))
                .andExpect(jsonPath("$.videosPublished", is(0)))
                .andExpect(jsonPath("$.recentProjects", hasSize(0)))
                .andExpect(jsonPath("$.youtubeConnected", is(false)))
                .andExpect(jsonPath("$.analyticsAvailable", is(false)))
                .andExpect(jsonPath("$.totalViews", nullValue()))
                .andExpect(jsonPath("$.averageEngagement", nullValue()))
                .andExpect(jsonPath("$.weeklyAnalytics", hasSize(0)))
                .andExpect(jsonPath("$.agentExecutionAvailable", is(false)))
                .andExpect(jsonPath("$.recentAgentRuns", hasSize(0)));
    }

    @Test
    void overviewReflectsActualPersistedProjectsAndPublishedCount() throws Exception {
        projectRepository.saveAndFlush(
                new Project("Draft Concept", "Tech", "Short", null, ProjectStatus.IDEA)
        );
        projectRepository.saveAndFlush(
                new Project("Live Release", "Engineering", "Tutorial", null, ProjectStatus.PUBLISHED)
        );

        mockMvc.perform(get("/api/dashboard/overview"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalProjects", is(2)))
                .andExpect(jsonPath("$.videosPublished", is(1)))
                .andExpect(jsonPath("$.recentProjects", hasSize(2)))
                .andExpect(jsonPath("$.youtubeConnected", is(false)))
                .andExpect(jsonPath("$.analyticsAvailable", is(false)))
                .andExpect(jsonPath("$.totalViews", nullValue()))
                .andExpect(jsonPath("$.averageEngagement", nullValue()));
    }

    @Test
    void overviewReflectsPersistedAgentRunsAndConfiguredAiAvailability() throws Exception {
        aiProperties.getGemini().setApiKey("test-key-present");
        Project project = projectRepository.saveAndFlush(
                new Project("Agent Overview Project", "AI", "Deep Dive", null, ProjectStatus.SCRIPTING)
        );
        AgentRun run = new AgentRun(
                project,
                AgentWorkflowMode.FULL_PIPELINE,
                "Draft video package for AI orchestration.",
                null,
                "GEMINI",
                "gemini-3.5-flash"
        );
        run.setStatus(AgentRunStatus.COMPLETED);
        AgentRun savedRun = agentRunRepository.saveAndFlush(run);
        agentStepRepository.saveAndFlush(
                new AgentStep(savedRun, 1, AgentRole.MANAGER, AgentStepStatus.COMPLETED, "Plan")
        );

        mockMvc.perform(get("/api/dashboard/overview"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.agentExecutionAvailable", is(true)))
                .andExpect(jsonPath("$.recentAgentRuns", hasSize(1)))
                .andExpect(jsonPath("$.recentAgentRuns[0].id", is(savedRun.getId().intValue())))
                .andExpect(jsonPath("$.recentAgentRuns[0].projectId", is(project.getId().intValue())))
                .andExpect(jsonPath("$.recentAgentRuns[0].projectTitle", is("Agent Overview Project")))
                .andExpect(jsonPath("$.recentAgentRuns[0].workflowMode", is("FULL_PIPELINE")))
                .andExpect(jsonPath("$.recentAgentRuns[0].status", is("COMPLETED")));
    }
}
