package com.creatoros.project;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.notNullValue;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.creatoros.project.ProjectDtos.CreateProjectRequest;
import com.creatoros.project.ProjectDtos.UpdateProjectRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
class ProjectControllerTest {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private ProjectRepository projectRepository;

    @Autowired
    private ObjectMapper objectMapper;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(this.context).build();
        projectRepository.deleteAll();
    }

    @Test
    void createListUpdateAndDeleteProjectLifecyclePersistsInDatabase() throws Exception {
        CreateProjectRequest createRequest = new CreateProjectRequest(
                "Spring Boot 4 Production Architecture",
                "Backend Engineering",
                "Deep Dive",
                "Cover virtual threads and modular monolith structure.",
                null
        );

        String createResponse = mockMvc.perform(post("/api/projects")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createRequest)))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", containsString("/api/projects/")))
                .andExpect(jsonPath("$.id", notNullValue()))
                .andExpect(jsonPath("$.title", is("Spring Boot 4 Production Architecture")))
                .andExpect(jsonPath("$.category", is("Backend Engineering")))
                .andExpect(jsonPath("$.status", is("IDEA")))
                .andExpect(jsonPath("$.createdAt", notNullValue()))
                .andExpect(jsonPath("$.updatedAt", notNullValue()))
                .andExpect(jsonPath("$.publishedAt", nullValue()))
                .andReturn()
                .getResponse()
                .getContentAsString();

        Long projectId = objectMapper.readTree(createResponse).get("id").asLong();

        mockMvc.perform(get("/api/projects"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].id", is(projectId.intValue())));

        UpdateProjectRequest publishRequest = new UpdateProjectRequest(
                null,
                null,
                null,
                null,
                ProjectStatus.PUBLISHED
        );

        mockMvc.perform(patch("/api/projects/{id}", projectId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(publishRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("PUBLISHED")))
                .andExpect(jsonPath("$.publishedAt", notNullValue()));

        mockMvc.perform(get("/api/projects").param("status", "PUBLISHED"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].id", is(projectId.intValue())));

        UpdateProjectRequest revertRequest = new UpdateProjectRequest(
                null,
                null,
                null,
                null,
                ProjectStatus.EDITING
        );

        mockMvc.perform(patch("/api/projects/{id}", projectId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(revertRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("EDITING")))
                .andExpect(jsonPath("$.publishedAt", nullValue()));

        mockMvc.perform(delete("/api/projects/{id}", projectId))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/projects/{id}", projectId))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.title", is("Resource Not Found")));
    }

    @Test
    void createProjectRejectsBlankFieldsWithProblemDetailValidationError() throws Exception {
        CreateProjectRequest invalidRequest = new CreateProjectRequest(
                "   ",
                "",
                null,
                null,
                null
        );

        mockMvc.perform(post("/api/projects")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidRequest)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title", is("Validation Error")))
                .andExpect(jsonPath("$.errors.title", notNullValue()))
                .andExpect(jsonPath("$.errors.category", notNullValue()));
    }

    @Test
    void updateProjectRejectsBlankTitleOrUnsupportedStatus() throws Exception {
        Project saved = projectRepository.saveAndFlush(
                new Project("Valid Title", "Engineering", null, null, ProjectStatus.IDEA)
        );

        mockMvc.perform(patch("/api/projects/{id}", saved.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"   \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title", is("Validation Error")));

        mockMvc.perform(patch("/api/projects/{id}", saved.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"NOT_A_STAGE\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title", is("Invalid Request Payload")));
    }

    @Test
    void supportsAllTenProductionLifecycleStatuses() throws Exception {
        Project saved = projectRepository.saveAndFlush(
                new Project("Full Pipeline Video", "CreatorOS", "Deep Dive", null, ProjectStatus.IDEA)
        );

        for (ProjectStatus stage : ProjectStatus.values()) {
            UpdateProjectRequest stageUpdate = new UpdateProjectRequest(null, null, null, null, stage);
            var actions = mockMvc.perform(patch("/api/projects/{id}", saved.getId())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(stageUpdate)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status", is(stage.name())));

            if (stage == ProjectStatus.PUBLISHED) {
                actions.andExpect(jsonPath("$.publishedAt", notNullValue()));
            } else {
                actions.andExpect(jsonPath("$.publishedAt", nullValue()));
            }
        }
    }
}
