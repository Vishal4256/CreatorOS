package com.creatoros.dashboard;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.creatoros.project.Project;
import com.creatoros.project.ProjectRepository;
import com.creatoros.project.ProjectStatus;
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

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(this.context).build();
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
}
