package com.creatoros.packaging;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.notNullValue;
import static org.hamcrest.Matchers.nullValue;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.creatoros.agent.AgentRunRepository;
import com.creatoros.agent.AgentStepRepository;
import com.creatoros.packaging.VideoPackageDtos.CreateVideoPackageRequest;
import com.creatoros.packaging.VideoPackageDtos.UpdateVideoPackageRequest;
import com.creatoros.project.Project;
import com.creatoros.project.ProjectRepository;
import com.creatoros.project.ProjectService;
import com.creatoros.project.ProjectStatus;
import com.creatoros.script.Script;
import com.creatoros.script.ScriptRepository;
import com.creatoros.script.ScriptService;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
class VideoPackageControllerTest {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private ProjectRepository projectRepository;

    @Autowired
    private ProjectService projectService;

    @Autowired
    private ScriptRepository scriptRepository;

    @Autowired
    private ScriptService scriptService;

    @Autowired
    private AgentRunRepository agentRunRepository;

    @Autowired
    private AgentStepRepository agentStepRepository;

    @Autowired
    private VideoPackageRepository videoPackageRepository;

    @Autowired
    private ObjectMapper objectMapper;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        cleanDatabase();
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
    void getReturnsEmptyTemplateWithoutPersistingAndPatchBeforeCreateReturnsNotFound() throws Exception {
        Project project = projectRepository.saveAndFlush(
                new Project("Packaging Lifecycle", "Engineering", "Tutorial", null, ProjectStatus.SCRIPTING)
        );

        mockMvc.perform(get("/api/projects/{projectId}/package", project.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.exists", is(false)))
                .andExpect(jsonPath("$.id", nullValue()))
                .andExpect(jsonPath("$.version", nullValue()))
                .andExpect(jsonPath("$.projectId", is(project.getId().intValue())))
                .andExpect(jsonPath("$.seoKeywords", hasSize(0)))
                .andExpect(jsonPath("$.seoTags", hasSize(0)))
                .andExpect(jsonPath("$.seoHashtags", hasSize(0)));

        assertFalse(videoPackageRepository.existsByProjectId(project.getId()));

        UpdateVideoPackageRequest patchBeforeCreate = new UpdateVideoPackageRequest(
                0L, null, null, null, "Premature Title",
                null, null, null, null, null, null, null, null, null
        );
        mockMvc.perform(patch("/api/projects/{projectId}/package", project.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(patchBeforeCreate)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.title", is("Resource Not Found")));
    }

    @Test
    void createValidatesLinkedScriptOwnershipAndPreventsDuplicateOrConcurrentPackages() throws Exception {
        Project projectA = projectRepository.saveAndFlush(
                new Project("Project A", "Tech", "Deep Dive", null, ProjectStatus.SCRIPTING)
        );
        Project projectB = projectRepository.saveAndFlush(
                new Project("Project B", "Tech", "Deep Dive", null, ProjectStatus.IDEA)
        );
        Script scriptA = scriptRepository.saveAndFlush(
                new Script(projectA, "Script A1", "Hook A1", "", "", "", "")
        );
        Script scriptB = scriptRepository.saveAndFlush(
                new Script(projectB, "Script B1", "Hook B1", "", "", "", "")
        );

        // Cross-project linkedScriptId must be rejected cleanly with 404
        CreateVideoPackageRequest crossProjectReq = new CreateVideoPackageRequest(
                scriptB.getId(), null, "Title", null, null,
                null, null, null, null, null, null, null
        );
        mockMvc.perform(post("/api/projects/{projectId}/package", projectA.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(crossProjectReq)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.title", is("Resource Not Found")));

        // Valid creation with same-project script
        CreateVideoPackageRequest validReq = new CreateVideoPackageRequest(
                scriptA.getId(),
                null,
                "Virtual Threads Explained Clearly",
                "Stop guessing why thread pools stall.",
                "Practical Java 25 architecture guide.",
                List.of("java 25", "virtual threads"),
                List.of("java", "spring boot"),
                List.of("#Java25", "#SpringBoot"),
                "Carrier Lane Diagram",
                "WAIT FREE",
                "Dark terminal on left, green virtual lanes on right.",
                "Minimalist dark tech abstract diagram background, high contrast."
        );

        mockMvc.perform(post("/api/projects/{projectId}/package", projectA.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validReq)))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", org.hamcrest.Matchers.containsString("/api/projects/" + projectA.getId() + "/package")))
                .andExpect(jsonPath("$.exists", is(true)))
                .andExpect(jsonPath("$.version", is(0)))
                .andExpect(jsonPath("$.linkedScriptId", is(scriptA.getId().intValue())))
                .andExpect(jsonPath("$.linkedScriptTitle", is("Script A1")))
                .andExpect(jsonPath("$.selectedTitle", is("Virtual Threads Explained Clearly")))
                .andExpect(jsonPath("$.seoHashtags", contains("#Java25", "#SpringBoot")));

        // Sequential duplicate POST returns 409 Conflict
        mockMvc.perform(post("/api/projects/{projectId}/package", projectA.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.title", is("Edit Conflict")));

        // Concurrent POST race on Project B: exactly one 201 Created and one 409 Conflict
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
            Callable<Integer> postCall = () -> {
                ready.countDown();
                start.await(5, TimeUnit.SECONDS);
                MvcResult result = mockMvc.perform(post("/api/projects/{projectId}/package", projectB.getId())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{}"))
                        .andReturn();
                return result.getResponse().getStatus();
            };

            Future<Integer> f1 = pool.submit(postCall);
            Future<Integer> f2 = pool.submit(postCall);
            ready.await(5, TimeUnit.SECONDS);
            start.countDown();

            List<Integer> statuses = List.of(f1.get(10, TimeUnit.SECONDS), f2.get(10, TimeUnit.SECONDS));
            assertEquals(1, statuses.stream().filter(code -> code == 201).count());
            assertEquals(1, statuses.stream().filter(code -> code == 409).count());
        }
    }

    @Test
    void patchUpdatesIndependentlyValidatesFieldsAndDetectsOptimisticLockConflicts() throws Exception {
        Project project = projectRepository.saveAndFlush(
                new Project("Editable Package", "Backend", "Deep Dive", null, ProjectStatus.PACKAGING)
        );
        Script script1 = scriptRepository.saveAndFlush(
                new Script(project, "First Draft", "Hook 1", "", "", "", "")
        );
        Script script2 = scriptRepository.saveAndFlush(
                new Script(project, "Second Draft", "Hook 2", "", "", "", "")
        );

        String createdJson = mockMvc.perform(post("/api/projects/{projectId}/package", project.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateVideoPackageRequest(
                                script1.getId(), null, "Initial Title", "Initial Hook", "Desc",
                                List.of("kw1"), List.of("tag1"), List.of("#Backend"),
                                "Concept 1", "FAST", "Visuals", "Prompt"
                        ))))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        long v0 = objectMapper.readTree(createdJson).get("version").asLong();
        assertEquals(0L, v0);

        // Update only SEO description and switch explicitly to script2
        UpdateVideoPackageRequest patch1 = new UpdateVideoPackageRequest(
                v0, script2.getId(), false, null, null, null,
                "Updated SEO description aligned with Second Draft.",
                null, null, null, null, null, null, null
        );
        mockMvc.perform(patch("/api/projects/{projectId}/package", project.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(patch1)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version", is(1)))
                .andExpect(jsonPath("$.linkedScriptId", is(script2.getId().intValue())))
                .andExpect(jsonPath("$.linkedScriptTitle", is("Second Draft")))
                .andExpect(jsonPath("$.selectedTitle", is("Initial Title")))
                .andExpect(jsonPath("$.seoDescription", is("Updated SEO description aligned with Second Draft.")));

        // Stale version v0 must fail with 409 Conflict exposing currentVersion=1
        UpdateVideoPackageRequest stalePatch = new UpdateVideoPackageRequest(
                0L, null, null, null, "Stale Overwrite",
                null, null, null, null, null, null, null, null, null
        );
        mockMvc.perform(patch("/api/projects/{projectId}/package", project.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(stalePatch)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.title", is("Edit Conflict")))
                .andExpect(jsonPath("$.currentVersion", is(1)))
                .andExpect(jsonPath("$.currentUpdatedAt", notNullValue()));

        // Validation: invalid hashtag and contradictory script link options
        UpdateVideoPackageRequest badHashtagPatch = new UpdateVideoPackageRequest(
                1L, null, null, null, null, null, null,
                null, null, List.of("missingHash"), null, null, null, null
        );
        mockMvc.perform(patch("/api/projects/{projectId}/package", project.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(badHashtagPatch)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title", is("Validation Error")));

        UpdateVideoPackageRequest conflictingLinkPatch = new UpdateVideoPackageRequest(
                1L, script1.getId(), true, null, null, null, null,
                null, null, null, null, null, null, null
        );
        mockMvc.perform(patch("/api/projects/{projectId}/package", project.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(conflictingLinkPatch)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title", is("Validation Error")));

        // Explicit unlink via clearLinkedScript=true
        UpdateVideoPackageRequest clearLinkPatch = new UpdateVideoPackageRequest(
                1L, null, true, null, null, null, null,
                null, null, null, null, null, null, null
        );
        mockMvc.perform(patch("/api/projects/{projectId}/package", project.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(clearLinkPatch)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version", is(2)))
                .andExpect(jsonPath("$.linkedScriptId", nullValue()))
                .andExpect(jsonPath("$.linkedScriptTitle", nullValue()));
    }

    @Test
    void deletingLinkedScriptClearsLinkAndDeletingProjectCascadesCleanly() throws Exception {
        Project project = projectRepository.saveAndFlush(
                new Project("Cascade Package Test", "Engineering", "Tutorial", null, ProjectStatus.IDEA)
        );
        Script script = scriptRepository.saveAndFlush(
                new Script(project, "Linked Script", "Hook", "Intro", "Main", "End", "CTA")
        );

        mockMvc.perform(post("/api/projects/{projectId}/package", project.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateVideoPackageRequest(
                                script.getId(), null, "Package Title", null, null,
                                null, null, null, null, null, null, null
                        ))))
                .andExpect(status().isCreated());

        // Delete linked script -> package persists with linkedScriptId cleared
        scriptService.deleteScript(project.getId(), script.getId());
        VideoPackage afterScriptDelete = videoPackageRepository.findByProjectId(project.getId()).orElseThrow();
        assertNull(afterScriptDelete.getLinkedScriptId());

        // Delete parent project -> VideoPackage removed cleanly without FK errors
        projectService.deleteProject(project.getId());
        assertFalse(videoPackageRepository.existsByProjectId(project.getId()));
        assertFalse(projectRepository.existsById(project.getId()));
    }
}
