package com.creatoros.ai;

import static org.hamcrest.Matchers.is;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.client.ExpectedCount.once;
import static org.springframework.test.web.client.ExpectedCount.times;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import java.net.ConnectException;
import java.net.http.HttpTimeoutException;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class GeminiAiProviderTest {

    private static final String TEST_API_KEY = "secret-test-key";
    private static final String DEFAULT_MODEL = "gemini-3.5-flash";
    private static final String DEFAULT_ENDPOINT =
            "https://generativelanguage.googleapis.com/v1beta/models/" + DEFAULT_MODEL + ":generateContent";

    private final ObjectMapper objectMapper = JsonMapper.builder().build();

    private AiProperties configuredProperties() {
        AiProperties properties = new AiProperties();
        properties.setMaxRetries(2);
        properties.getGemini().setApiKey(TEST_API_KEY);
        return properties;
    }

    private GeminiAiProvider createProvider(
            AiProperties properties,
            RestClient.Builder builder,
            List<Long> sleepDurations
    ) {
        return new GeminiAiProvider(
                builder.build(),
                properties,
                objectMapper,
                sleepDurations::add
        );
    }

    @Test
    void defaultModelIsGemini35FlashAndConfiguredReflectsApiKey() {
        AiProperties properties = new AiProperties();
        RestClient.Builder builder = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com");
        GeminiAiProvider unconfigured = createProvider(properties, builder, new ArrayList<>());

        assertEquals("gemini", unconfigured.providerId());
        assertEquals("GEMINI", unconfigured.providerDisplayName());
        assertEquals(DEFAULT_MODEL, unconfigured.modelName());
        assertFalse(unconfigured.isConfigured());

        properties.getGemini().setApiKey(TEST_API_KEY);
        properties.getGemini().setModel("gemini-2.5-flash");
        GeminiAiProvider configured = createProvider(properties, builder, new ArrayList<>());

        assertTrue(configured.isConfigured());
        assertEquals("gemini-2.5-flash", configured.modelName());
    }

    @Test
    void throwsWithoutCallingUpstreamWhenApiKeyIsMissing() {
        AiProperties properties = new AiProperties();
        RestClient.Builder builder = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        GeminiAiProvider provider = createProvider(properties, builder, new ArrayList<>());

        AiServiceException ex = assertThrows(
                AiServiceException.class,
                () -> provider.generate(new AiGenerationCommand("System", "Prompt", 0.7, 300))
        );

        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, ex.getStatus());
        server.verify();
    }

    @Test
    void sendsGenerateContentRequestAndExtractsMultiPartTextSkippingThoughtParts() {
        AiProperties properties = configuredProperties();
        RestClient.Builder builder = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        List<Long> sleepDurations = new ArrayList<>();
        GeminiAiProvider provider = createProvider(properties, builder, sleepDurations);

        String responseJson = """
                {
                  "candidates": [
                    {
                      "finishReason": "STOP",
                      "content": {
                        "role": "model",
                        "parts": [
                          { "thought": true, "text": "Internal reasoning that must be ignored." },
                          { "text": "AI Just Changed Everything" },
                          { "text": "(And Nobody Noticed)" }
                        ]
                      }
                    }
                  ]
                }
                """;

        server.expect(once(), requestTo(DEFAULT_ENDPOINT))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("x-goog-api-key", TEST_API_KEY))
                .andExpect(jsonPath("$.system_instruction.parts[0].text",
                        is("You are a YouTube script assistant.")))
                .andExpect(jsonPath("$.contents[0].role", is("user")))
                .andExpect(jsonPath("$.contents[0].parts[0].text",
                        is("Generate a hook about Java 25.")))
                .andExpect(jsonPath("$.generationConfig.temperature", is(0.65)))
                .andExpect(jsonPath("$.generationConfig.maxOutputTokens", is(400)))
                .andRespond(withSuccess(responseJson, MediaType.APPLICATION_JSON));

        AiGenerationResult result = provider.generate(new AiGenerationCommand(
                "You are a YouTube script assistant.",
                "Generate a hook about Java 25.",
                0.65,
                400
        ));

        assertEquals("AI Just Changed Everything\n(And Nobody Noticed)", result.text());
        assertEquals("GEMINI", result.provider());
        assertEquals(DEFAULT_MODEL, result.model());
        assertNotNull(result.generatedAt());
        assertTrue(sleepDurations.isEmpty());
        server.verify();
    }

    @Test
    void doesNotRetryClientErrorsAndNeverExposesApiKey() {
        assertClientErrorNotRetried(HttpStatus.BAD_REQUEST, HttpStatus.BAD_GATEWAY, "Invalid AI Request");
        assertClientErrorNotRetried(HttpStatus.UNAUTHORIZED, HttpStatus.BAD_GATEWAY, "AI Authentication Failed");
        assertClientErrorNotRetried(HttpStatus.FORBIDDEN, HttpStatus.BAD_GATEWAY, "AI Authentication Failed");
        assertClientErrorNotRetried(HttpStatus.TOO_MANY_REQUESTS, HttpStatus.TOO_MANY_REQUESTS, null);
    }

    private void assertClientErrorNotRetried(
            HttpStatus upstreamStatus,
            HttpStatus expectedMappedStatus,
            String expectedTitle
    ) {
        AiProperties properties = configuredProperties();
        RestClient.Builder builder = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        List<Long> sleepDurations = new ArrayList<>();
        GeminiAiProvider provider = createProvider(properties, builder, sleepDurations);

        server.expect(once(), requestTo(DEFAULT_ENDPOINT))
                .andExpect(method(HttpMethod.POST))
                .andRespond(withStatus(upstreamStatus)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body("{\"error\":{\"message\":\"Upstream rejected " + TEST_API_KEY + "\"}}"));

        AiServiceException ex = assertThrows(
                AiServiceException.class,
                () -> provider.generate(new AiGenerationCommand("System", "Prompt", 0.7, 300))
        );

        assertEquals(expectedMappedStatus, ex.getStatus());
        if (expectedTitle != null) {
            assertEquals(expectedTitle, ex.getTitle());
        }
        assertFalse(ex.getMessage().contains(TEST_API_KEY));
        assertTrue(sleepDurations.isEmpty());
        server.verify();
    }

    @Test
    void retriesTransientServerErrorsWithExponentialBackoffUntilSuccess() {
        AiProperties properties = configuredProperties();
        RestClient.Builder builder = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        List<Long> sleepDurations = new ArrayList<>();
        GeminiAiProvider provider = createProvider(properties, builder, sleepDurations);

        server.expect(once(), requestTo(DEFAULT_ENDPOINT))
                .andRespond(withStatus(HttpStatus.SERVICE_UNAVAILABLE));
        server.expect(once(), requestTo(DEFAULT_ENDPOINT))
                .andRespond(withStatus(HttpStatus.INTERNAL_SERVER_ERROR));
        server.expect(once(), requestTo(DEFAULT_ENDPOINT))
                .andRespond(withSuccess(
                        "{\"candidates\":[{\"finishReason\":\"STOP\",\"content\":{\"parts\":[{\"text\":\"Recovered draft\"}]}}]}",
                        MediaType.APPLICATION_JSON
                ));

        AiGenerationResult result = provider.generate(
                new AiGenerationCommand("System", "Prompt", 0.7, 300)
        );

        assertEquals("Recovered draft", result.text());
        assertEquals(2, sleepDurations.size());
        assertTrue(sleepDurations.get(0) > 0);
        assertEquals(sleepDurations.get(0) * 2, sleepDurations.get(1));
        server.verify();
    }

    @Test
    void stopsRetryingAfterMaxRetriesOnPersistent503() {
        AiProperties properties = configuredProperties();
        RestClient.Builder builder = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        List<Long> sleepDurations = new ArrayList<>();
        GeminiAiProvider provider = createProvider(properties, builder, sleepDurations);

        server.expect(times(3), requestTo(DEFAULT_ENDPOINT))
                .andRespond(withStatus(HttpStatus.SERVICE_UNAVAILABLE));

        AiServiceException ex = assertThrows(
                AiServiceException.class,
                () -> provider.generate(new AiGenerationCommand("System", "Prompt", 0.7, 300))
        );

        assertTrue(ex.getStatus().is5xxServerError());
        assertEquals(2, sleepDurations.size());
        server.verify();
    }

    @Test
    void retriesConnectionFailuresAndFailsCleanlyWithoutLeakingSecrets() {
        AiProperties properties = configuredProperties();
        RestClient.Builder builder = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        List<Long> sleepDurations = new ArrayList<>();
        GeminiAiProvider provider = createProvider(properties, builder, sleepDurations);

        server.expect(times(3), requestTo(DEFAULT_ENDPOINT))
                .andRespond(request -> {
                    throw new ResourceAccessException(
                            "I/O error",
                            new ConnectException("Connection refused")
                    );
                });

        AiServiceException ex = assertThrows(
                AiServiceException.class,
                () -> provider.generate(new AiGenerationCommand("System", "Prompt", 0.7, 300))
        );

        assertTrue(ex.getStatus().is5xxServerError());
        assertEquals(2, sleepDurations.size());
        assertFalse(ex.getMessage().contains(TEST_API_KEY));
        server.verify();
    }

    @Test
    void doesNotRetryOnTimeoutAndMapsToGatewayTimeout() {
        AiProperties properties = configuredProperties();
        RestClient.Builder builder = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        List<Long> sleepDurations = new ArrayList<>();
        GeminiAiProvider provider = createProvider(properties, builder, sleepDurations);

        server.expect(once(), requestTo(DEFAULT_ENDPOINT))
                .andRespond(request -> {
                    throw new ResourceAccessException(
                            "Read timed out",
                            new HttpTimeoutException("request timed out")
                    );
                });

        AiServiceException ex = assertThrows(
                AiServiceException.class,
                () -> provider.generate(new AiGenerationCommand("System", "Prompt", 0.7, 300))
        );

        assertEquals(HttpStatus.GATEWAY_TIMEOUT, ex.getStatus());
        assertTrue(sleepDurations.isEmpty());
        server.verify();
    }

    @Test
    void rejectsPromptBlockedSafetyFilteredAndEmptyResponses() {
        assertInvalidOrBlockedResponse("{\"promptFeedback\":{\"blockReason\":\"SAFETY\"}}");
        assertInvalidOrBlockedResponse(
                "{\"candidates\":[{\"finishReason\":\"SAFETY\",\"content\":{\"parts\":[]}}]}"
        );
        assertInvalidOrBlockedResponse("{\"candidates\":[]}");
        assertInvalidOrBlockedResponse(
                "{\"candidates\":[{\"finishReason\":\"STOP\",\"content\":{\"parts\":[{\"text\":\"   \"}]}}]}"
        );
    }

    private void assertInvalidOrBlockedResponse(String responseJson) {
        AiProperties properties = configuredProperties();
        RestClient.Builder builder = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        List<Long> sleepDurations = new ArrayList<>();
        GeminiAiProvider provider = createProvider(properties, builder, sleepDurations);

        server.expect(once(), requestTo(DEFAULT_ENDPOINT))
                .andRespond(withSuccess(responseJson, MediaType.APPLICATION_JSON));

        assertThrows(
                AiServiceException.class,
                () -> provider.generate(new AiGenerationCommand("System", "Prompt", 0.7, 300))
        );
        assertTrue(sleepDurations.isEmpty());
        server.verify();
    }

    @Test
    void includesResponseMimeTypeWhenRequestedWithoutBreakingDefaultCommand() {
        AiProperties properties = configuredProperties();
        RestClient.Builder builder = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        GeminiAiProvider provider = createProvider(properties, builder, new ArrayList<>());

        server.expect(once(), requestTo(DEFAULT_ENDPOINT))
                .andExpect(method(HttpMethod.POST))
                .andExpect(jsonPath("$.generationConfig.responseMimeType", is("application/json")))
                .andRespond(withSuccess(
                        "{\"candidates\":[{\"finishReason\":\"STOP\",\"content\":{\"parts\":[{\"text\":\"{\\\"ok\\\":true}\"}]}}]}",
                        MediaType.APPLICATION_JSON
                ));

        AiGenerationResult result = provider.generate(new AiGenerationCommand(
                "Return JSON",
                "Check",
                0.3,
                250,
                "application/json"
        ));

        assertEquals("{\"ok\":true}", result.text());
        server.verify();
    }
}
