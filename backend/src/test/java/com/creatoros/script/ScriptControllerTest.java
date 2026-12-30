package com.creatoros.script;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.notNullValue;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.creatoros.project.Project;
import com.creatoros.project.ProjectRepository;
import com.creatoros.project.ProjectStatus;
import com.creatoros.script.ScriptDtos.CreateScriptRequest;
import com.creatoros.script.ScriptDtos.UpdateScriptRequest;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
class ScriptControllerTest {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private ProjectRepository projectRepository;

    @Autowired
    private ScriptRepository scriptRepository;

    @Autowired
    private ObjectMapper objectMapper;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(this.context).build();
        scriptRepository.deleteAll();
        projectRepository.deleteAll();
    }

    @AfterEach
    void tearDown() {
        scriptRepository.deleteAll();
        projectRepository.deleteAll();
    }

    @Test
    void createListUpdateAndDeleteScriptWithAllSixSections() throws Exception {
        Project project = projectRepository.saveAndFlush(
                new Project("AI Coding Breakdown", "Engineering", "Deep Dive", null, ProjectStatus.SCRIPTING)
        );

        CreateScriptRequest createRequest = new CreateScriptRequest(
                "Main Episode Script v1",
                "Stop writing boilerplate dashboards by hand.",
                "In this episode we inspect our production pipeline.",
                "Section 1: Schema\nSection 2: Autosave\nSection 3: Verification",
                "That completes the production setup.",
                "Subscribe for Milestone 3 when we wire Gemini."
        );

        String createdBody = mockMvc.perform(post("/api/projects/{projectId}/scripts", project.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createRequest)))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", containsString("/api/projects/" + project.getId() + "/scripts/")))
                .andExpect(jsonPath("$.id", notNullValue()))
                .andExpect(jsonPath("$.projectId", is(project.getId().intValue())))
                .andExpect(jsonPath("$.version", is(0)))
                .andExpect(jsonPath("$.title", is("Main Episode Script v1")))
                .andExpect(jsonPath("$.hook", is("Stop writing boilerplate dashboards by hand.")))
                .andExpect(jsonPath("$.introduction", is("In this episode we inspect our production pipeline.")))
                .andExpect(jsonPath("$.mainContent", containsString("Section 2: Autosave")))
                .andExpect(jsonPath("$.conclusion", is("That completes the production setup.")))
                .andExpect(jsonPath("$.callToAction", is("Subscribe for Milestone 3 when we wire Gemini.")))
                .andExpect(jsonPath("$.createdAt", notNullValue()))
                .andExpect(jsonPath("$.updatedAt", notNullValue()))
                .andReturn()
                .getResponse()
                .getContentAsString();

        JsonNode createdJson = objectMapper.readTree(createdBody);
        long scriptId = createdJson.get("id").asLong();

        mockMvc.perform(get("/api/projects/{projectId}/scripts", project.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].id", is((int) scriptId)));

        mockMvc.perform(get("/api/projects/{projectId}/scripts/{scriptId}", project.getId(), scriptId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title", is("Main Episode Script v1")));

        UpdateScriptRequest updateRequest = new UpdateScriptRequest(
                0L,
                "Main Episode Script v2",
                "Updated hook for retention.",
                null,
                null,
                null,
                null
        );

        mockMvc.perform(patch("/api/projects/{projectId}/scripts/{scriptId}", project.getId(), scriptId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version", is(1)))
                .andExpect(jsonPath("$.title", is("Main Episode Script v2")))
                .andExpect(jsonPath("$.hook", is("Updated hook for retention.")))
                .andExpect(jsonPath("$.introduction", is("In this episode we inspect our production pipeline.")));

        // Identical duplicate autosave payload with latest version should remain clean and idempotent
        UpdateScriptRequest duplicateRequest = new UpdateScriptRequest(
                1L,
                "Main Episode Script v2",
                "Updated hook for retention.",
                "In this episode we inspect our production pipeline.",
                "Section 1: Schema\nSection 2: Autosave\nSection 3: Verification",
                "That completes the production setup.",
                "Subscribe for Milestone 3 when we wire Gemini."
        );

        mockMvc.perform(patch("/api/projects/{projectId}/scripts/{scriptId}", project.getId(), scriptId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(duplicateRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version", is(1)));

        mockMvc.perform(delete("/api/projects/{projectId}/scripts/{scriptId}", project.getId(), scriptId))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/projects/{projectId}/scripts/{scriptId}", project.getId(), scriptId))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.title", is("Resource Not Found")));
    }

    @Test
    void preventsAccessingOrMutatingScriptThroughUnrelatedProjectId() throws Exception {
        Project projectA = projectRepository.saveAndFlush(
                new Project("Project A", "Tech", null, null, ProjectStatus.IDEA)
        );
        Project projectB = projectRepository.saveAndFlush(
                new Project("Project B", "Tech", null, null, ProjectStatus.IDEA)
        );

        Script scriptA = scriptRepository.saveAndFlush(
                new Script(projectA, "Project A Script", "Hook", "", "", "", "")
        );

        mockMvc.perform(get("/api/projects/{projectId}/scripts/{scriptId}", projectB.getId(), scriptA.getId()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.title", is("Resource Not Found")));

        UpdateScriptRequest crossUpdate = new UpdateScriptRequest(
                scriptA.getVersion(),
                "Hijacked Title",
                null,
                null,
                null,
                null,
                null
        );

        mockMvc.perform(patch("/api/projects/{projectId}/scripts/{scriptId}", projectB.getId(), scriptA.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(crossUpdate)))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/projects/{projectId}/scripts/{scriptId}", projectB.getId(), scriptA.getId()))
                .andExpect(status().isNotFound());

        assertEquals(1, scriptRepository.findByProjectIdOrderByUpdatedAtDescIdDesc(projectA.getId()).size());
    }

    @Test
    void rejectsStaleVersionWith409ConflictWithoutOverwritingNewerChanges() throws Exception {
        Project project = projectRepository.saveAndFlush(
                new Project("Concurrency Video", "Engineering", null, null, ProjectStatus.SCRIPTING)
        );
        Script script = scriptRepository.saveAndFlush(
                new Script(project, "Initial Draft", "Hook v0", "", "", "", "")
        );

        UpdateScriptRequest firstEditorSave = new UpdateScriptRequest(
                0L,
                "First Editor Title",
                "Hook from tab 1",
                null,
                null,
                null,
                null
        );

        mockMvc.perform(patch("/api/projects/{projectId}/scripts/{scriptId}", project.getId(), script.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(firstEditorSave)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version", is(1)));

        UpdateScriptRequest staleEditorSave = new UpdateScriptRequest(
                0L,
                "Stale Overwrite Attempt",
                "Old tab hook",
                null,
                null,
                null,
                null
        );

        mockMvc.perform(patch("/api/projects/{projectId}/scripts/{scriptId}", project.getId(), script.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(staleEditorSave)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.title", is("Edit Conflict")))
                .andExpect(jsonPath("$.currentVersion", is(1)));

        Script persisted = scriptRepository.findById(script.getId()).orElseThrow();
        assertEquals("First Editor Title", persisted.getTitle());
        assertEquals("Hook from tab 1", persisted.getHook());
    }

    @Test
    void validatesScriptFieldsAndMissingProjectOrScript() throws Exception {
        Project project = projectRepository.saveAndFlush(
                new Project("Validation Video", "Tech", null, null, ProjectStatus.IDEA)
        );

        mockMvc.perform(post("/api/projects/{projectId}/scripts", project.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"   \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title", is("Validation Error")))
                .andExpect(jsonPath("$.errors.title", notNullValue()));

        Script script = scriptRepository.saveAndFlush(
                new Script(project, "Valid Script", "", "", "", "", "")
        );

        mockMvc.perform(patch("/api/projects/{projectId}/scripts/{scriptId}", project.getId(), script.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title", is("Validation Error")))
                .andExpect(jsonPath("$.errors.version", notNullValue()))
                .andExpect(jsonPath("$.errors.title", notNullValue()));

        mockMvc.perform(get("/api/projects/999999/scripts"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.title", is("Resource Not Found")));
    }

    @Test
    void deletingProjectSafelyDeletesAssociatedScripts() throws Exception {
        Project project = projectRepository.saveAndFlush(
                new Project("Delete Cascade Video", "Engineering", null, null, ProjectStatus.SCRIPTING)
        );
        scriptRepository.saveAndFlush(new Script(project, "Draft A", "Hook A", "", "", "", ""));
        scriptRepository.saveAndFlush(new Script(project, "Draft B", "Hook B", "", "", "", ""));

        assertEquals(2, scriptRepository.findByProjectIdOrderByUpdatedAtDescIdDesc(project.getId()).size());

        mockMvc.perform(delete("/api/projects/{id}", project.getId()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/projects/{id}", project.getId()))
                .andExpect(status().isNotFound());
        assertEquals(0, scriptRepository.findByProjectIdOrderByUpdatedAtDescIdDesc(project.getId()).size());
    }
}
