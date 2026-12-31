package com.creatoros.ai;

import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.notNullValue;
import static org.hamcrest.Matchers.nullValue;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.creatoros.project.Project;
import com.creatoros.project.ProjectRepository;
import com.creatoros.project.ProjectStatus;
import com.creatoros.script.Script;
import com.creatoros.script.ScriptRepository;
import java.time.Instant;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
class ScriptAiControllerTest {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private ProjectRepository projectRepository;

    @Autowired
    private ScriptRepository scriptRepository;

    @MockitoBean
    private GeminiAiProvider geminiAiProvider;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        scriptRepository.deleteAll();
        projectRepository.deleteAll();

        when(geminiAiProvider.providerId()).thenReturn("gemini");
        when(geminiAiProvider.providerDisplayName()).thenReturn("GEMINI");
        when(geminiAiProvider.modelName()).thenReturn("gemini-3.5-flash");
    }

    @AfterEach
    void tearDown() {
        scriptRepository.deleteAll();
        projectRepository.deleteAll();
    }

    @Test
    void statusEndpointReportsConfiguredAndUnconfiguredStates() throws Exception {
        when(geminiAiProvider.isConfigured()).thenReturn(false);

        mockMvc.perform(get("/api/ai/status"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.available", is(false)))
                .andExpect(jsonPath("$.provider", nullValue()))
                .andExpect(jsonPath("$.model", nullValue()));

        when(geminiAiProvider.isConfigured()).thenReturn(true);

        mockMvc.perform(get("/api/ai/status"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.available", is(true)))
                .andExpect(jsonPath("$.provider", is("GEMINI")))
                .andExpect(jsonPath("$.model", is("gemini-3.5-flash")));
    }

    @Test
    void aiAssistReturnsPreviewWithoutModifyingSavedScriptInDatabase() throws Exception {
        Project project = projectRepository.saveAndFlush(
                new Project("Hybrid Editor Video", "Engineering", "Tutorial", null, ProjectStatus.SCRIPTING)
        );
        Script script = scriptRepository.saveAndFlush(
                new Script(project, "Original Title", "Original Hook", "", "", "", "")
        );

        when(geminiAiProvider.isConfigured()).thenReturn(true);
        when(geminiAiProvider.generate(any(AiGenerationCommand.class)))
                .thenReturn(new AiGenerationResult(
                        "Improved Hook Preview",
                        "GEMINI",
                        "gemini-3.5-flash",
                        Instant.now()
                ));

        String payload = """
                {
                  "scriptId": %d,
                  "section": "HOOK",
                  "action": "IMPROVE",
                  "currentContent": "Original Hook"
                }
                """.formatted(script.getId());

        mockMvc.perform(post("/api/projects/{projectId}/scripts/ai-assist", project.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.projectId", is(project.getId().intValue())))
                .andExpect(jsonPath("$.scriptId", is(script.getId().intValue())))
                .andExpect(jsonPath("$.section", is("HOOK")))
                .andExpect(jsonPath("$.action", is("IMPROVE")))
                .andExpect(jsonPath("$.generatedText", is("Improved Hook Preview")))
                .andExpect(jsonPath("$.provider", is("GEMINI")))
                .andExpect(jsonPath("$.model", is("gemini-3.5-flash")))
                .andExpect(jsonPath("$.generatedAt", notNullValue()));

        // Verify AI preview NEVER modifies or saves the database record before Accept
        Script reloaded = scriptRepository.findById(script.getId()).orElseThrow();
        assertEquals("Original Hook", reloaded.getHook());
        assertEquals(0L, reloaded.getVersion());
    }

    @Test
    void rejectsCrossProjectScriptIdAndInvalidCombinationsAndMapsProviderErrors() throws Exception {
        Project projectA = projectRepository.saveAndFlush(
                new Project("Project A", "Tech", null, null, ProjectStatus.IDEA)
        );
        Project projectB = projectRepository.saveAndFlush(
                new Project("Project B", "Tech", null, null, ProjectStatus.IDEA)
        );
        Script scriptA = scriptRepository.saveAndFlush(
                new Script(projectA, "Script A", "Hook A", "", "", "", "")
        );

        String crossProjectPayload = """
                {
                  "scriptId": %d,
                  "section": "HOOK",
                  "action": "GENERATE"
                }
                """.formatted(scriptA.getId());

        mockMvc.perform(post("/api/projects/{projectId}/scripts/ai-assist", projectB.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(crossProjectPayload))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.title", is("Resource Not Found")));

        String invalidActionPayload = """
                {
                  "section": "MAIN_CONTENT",
                  "action": "EXPAND",
                  "currentContent": "Body text"
                }
                """;

        mockMvc.perform(post("/api/projects/{projectId}/scripts/ai-assist", projectA.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidActionPayload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title", is("Unsupported AI Action")));

        when(geminiAiProvider.generate(any(AiGenerationCommand.class)))
                .thenThrow(new AiServiceException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        "AI Rate Limit Reached",
                        "Gemini rate limit reached."
                ));

        mockMvc.perform(post("/api/projects/{projectId}/scripts/ai-assist", projectA.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"section\":\"HOOK\",\"action\":\"GENERATE\"}"))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.title", is("AI Rate Limit Reached")));
    }
}
