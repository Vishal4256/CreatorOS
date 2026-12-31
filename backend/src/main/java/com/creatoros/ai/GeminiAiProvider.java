package com.creatoros.ai;

import java.net.http.HttpTimeoutException;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.LongConsumer;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * Google Gemini provider calling the REST generateContent endpoint:
 * POST /v1beta/models/{model}:generateContent
 */
@Component
public class GeminiAiProvider implements AiProvider {

    static final String GENERATE_CONTENT_PATH = "/v1beta/models/{model}:generateContent";
    private static final String DEFAULT_MODEL = "gemini-3.5-flash";
    private static final Logger log = LoggerFactory.getLogger(GeminiAiProvider.class);
    private static final Set<String> SAFETY_STOP_REASONS = Set.of(
            "SAFETY",
            "RECITATION",
            "BLOCKLIST",
            "PROHIBITED_CONTENT",
            "SPII"
    );

    private final RestClient restClient;
    private final AiProperties properties;
    private final ObjectMapper objectMapper;
    private final LongConsumer sleeper;

    @Autowired
    public GeminiAiProvider(
            @Qualifier("geminiRestClient") RestClient restClient,
            AiProperties properties,
            ObjectMapper objectMapper
    ) {
        this(restClient, properties, objectMapper, GeminiAiProvider::sleepQuietly);
    }

    GeminiAiProvider(
            RestClient restClient,
            AiProperties properties,
            ObjectMapper objectMapper,
            LongConsumer sleeper
    ) {
        this.restClient = restClient;
        this.properties = properties;
        this.objectMapper = objectMapper;
        this.sleeper = sleeper;
    }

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
        String key = properties.getGemini().getApiKey();
        return key != null && !key.isBlank();
    }

    @Override
    public String modelName() {
        String model = properties.getGemini().getModel();
        return (model == null || model.isBlank()) ? DEFAULT_MODEL : model.trim();
    }

    @Override
    public AiGenerationResult generate(AiGenerationCommand command) {
        if (!isConfigured()) {
            throw new AiServiceException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "AI Provider Not Configured",
                    "Gemini API is not configured on the backend. Set GEMINI_API_KEY in the server environment."
            );
        }

        String model = modelName();
        Map<String, Object> payload = buildPayload(command);
        int maxAttempts = 1 + Math.max(0, properties.getMaxRetries());
        long backoffMs = Math.max(50L, properties.getInitialBackoffMs());

        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                String rawResponse = restClient.post()
                        .uri(GENERATE_CONTENT_PATH, model)
                        .header("x-goog-api-key", properties.getGemini().getApiKey().trim())
                        .contentType(MediaType.APPLICATION_JSON)
                        .accept(MediaType.APPLICATION_JSON)
                        .body(payload)
                        .retrieve()
                        .body(String.class);

                String text = extractGeneratedText(rawResponse);
                return new AiGenerationResult(
                        text,
                        providerDisplayName(),
                        model,
                        Instant.now()
                );
            } catch (HttpClientErrorException ex) {
                throw mapClientError(ex);
            } catch (HttpServerErrorException ex) {
                int code = ex.getStatusCode().value();
                log.warn("Gemini generateContent transient server error (HTTP {}, attempt {}/{})",
                        code, attempt, maxAttempts);
                if (attempt == maxAttempts || !isRetryableServerStatus(code)) {
                    throw new AiServiceException(
                            HttpStatus.BAD_GATEWAY,
                            "AI Provider Unavailable",
                            "Gemini returned an upstream server error (HTTP " + code + "). Please try again."
                    );
                }
                sleepBeforeRetry(backoffMs, attempt);
            } catch (ResourceAccessException ex) {
                boolean isTimeout = hasCause(ex, HttpTimeoutException.class)
                        || hasTimeoutMessage(ex.getMessage());
                log.warn("Gemini generateContent connection/timeout failure (attempt {}/{}, timeout={})",
                        attempt, maxAttempts, isTimeout);

                if (isTimeout) {
                    throw new AiServiceException(
                            HttpStatus.GATEWAY_TIMEOUT,
                            "AI Generation Timed Out",
                            "The Gemini API request timed out. Your manual script content was preserved.",
                            ex
                    );
                }
                if (attempt == maxAttempts) {
                    throw new AiServiceException(
                            HttpStatus.BAD_GATEWAY,
                            "AI Connection Failed",
                            "Unable to reach the Gemini API after retries. Your manual script content was preserved.",
                            ex
                    );
                }
                sleepBeforeRetry(backoffMs, attempt);
            }
        }

        throw new AiServiceException(
                HttpStatus.BAD_GATEWAY,
                "AI Generation Failed",
                "Gemini request did not complete."
        );
    }

    private Map<String, Object> buildPayload(AiGenerationCommand command) {
        Map<String, Object> payload = new LinkedHashMap<>();

        if (command.systemInstruction() != null && !command.systemInstruction().isBlank()) {
            payload.put("system_instruction", Map.of(
                    "parts", List.of(Map.of("text", command.systemInstruction()))
            ));
        }

        payload.put("contents", List.of(Map.of(
                "role", "user",
                "parts", List.of(Map.of("text", command.userInput()))
        )));

        Map<String, Object> generationConfig = new LinkedHashMap<>();
        generationConfig.put("temperature", command.temperature());
        generationConfig.put("maxOutputTokens", command.maxOutputTokens());
        if (command.responseMimeType() != null && !command.responseMimeType().isBlank()) {
            generationConfig.put("responseMimeType", command.responseMimeType().trim());
        }
        payload.put("generationConfig", generationConfig);

        return payload;
    }

    private String extractGeneratedText(String rawResponse) {
        if (rawResponse == null || rawResponse.isBlank()) {
            throw new AiServiceException(
                    HttpStatus.BAD_GATEWAY,
                    "Empty AI Response",
                    "Gemini returned an empty response."
            );
        }

        JsonNode root;
        try {
            root = objectMapper.readTree(rawResponse);
        } catch (Exception ex) {
            throw new AiServiceException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid AI Response",
                    "Unable to parse the response returned by Gemini.",
                    ex
            );
        }

        JsonNode errorNode = root.path("error");
        if (!errorNode.isMissingNode() && !errorNode.isNull()) {
            throw new AiServiceException(
                    HttpStatus.BAD_GATEWAY,
                    "AI Generation Failed",
                    "Gemini rejected the generation request."
            );
        }

        String blockReason = root.path("promptFeedback").path("blockReason").asString("");
        if (!blockReason.isBlank()) {
            throw safetyException();
        }

        JsonNode candidates = root.path("candidates");
        if (!candidates.isArray() || candidates.isEmpty()) {
            throw new AiServiceException(
                    HttpStatus.BAD_GATEWAY,
                    "Empty AI Response",
                    "Gemini returned no generated candidates. Try adjusting your prompt or retrying."
            );
        }

        JsonNode firstCandidate = candidates.get(0);
        String finishReason = firstCandidate.path("finishReason").asString("").toUpperCase(Locale.ROOT);
        if (SAFETY_STOP_REASONS.contains(finishReason)) {
            throw safetyException();
        }

        StringBuilder extracted = new StringBuilder();
        JsonNode parts = firstCandidate.path("content").path("parts");
        if (parts.isArray()) {
            for (JsonNode part : parts) {
                if (part.path("thought").asBoolean(false)) {
                    continue;
                }
                String text = part.path("text").asString("");
                if (!text.isEmpty()) {
                    if (!extracted.isEmpty()) {
                        extracted.append('\n');
                    }
                    extracted.append(text);
                }
            }
        }

        String result = extracted.toString().trim();
        if (result.isEmpty()) {
            throw new AiServiceException(
                    HttpStatus.BAD_GATEWAY,
                    "Empty AI Response",
                    "Gemini returned an empty or safety-filtered response. Try adjusting your content and retrying."
            );
        }

        return result;
    }

    private AiServiceException safetyException() {
        return new AiServiceException(
                HttpStatus.BAD_GATEWAY,
                "Content Filtered by Safety Policy",
                "Gemini filtered this generation due to safety guidelines. Adjust the prompt or script text and try again."
        );
    }

    private AiServiceException mapClientError(HttpClientErrorException ex) {
        int code = ex.getStatusCode().value();
        log.warn("Gemini generateContent rejected request (HTTP {})", code);

        if (code == 429) {
            return new AiServiceException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "AI Rate Limit Reached",
                    "Gemini rate limit reached. Please wait a moment and try again."
            );
        }
        if (code == 401 || code == 403) {
            return new AiServiceException(
                    HttpStatus.BAD_GATEWAY,
                    "AI Authentication Failed",
                    "Gemini API authentication failed. Verify GEMINI_API_KEY and API access in Google AI Studio."
            );
        }
        if (code == 400) {
            return new AiServiceException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid AI Request",
                    "Gemini rejected the request format or model configuration."
            );
        }
        return new AiServiceException(
                HttpStatus.BAD_GATEWAY,
                "AI Request Rejected",
                "Gemini rejected the generation request (HTTP " + code + ")."
        );
    }

    private boolean isRetryableServerStatus(int code) {
        return code == 500 || code == 502 || code == 503 || code == 504;
    }

    private void sleepBeforeRetry(long initialBackoffMs, int attempt) {
        long delay = initialBackoffMs * (1L << (attempt - 1));
        sleeper.accept(delay);
    }

    private boolean hasCause(Throwable throwable, Class<? extends Throwable> targetType) {
        Throwable cursor = throwable;
        while (cursor != null) {
            if (targetType.isInstance(cursor)) {
                return true;
            }
            cursor = cursor.getCause();
        }
        return false;
    }

    private boolean hasTimeoutMessage(String message) {
        return message != null && message.toLowerCase(Locale.ROOT).contains("timed out");
    }

    private static void sleepQuietly(long millis) {
        try {
            Thread.sleep(millis);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new AiServiceException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "AI Request Interrupted",
                    "AI generation was interrupted.",
                    ex
            );
        }
    }
}
