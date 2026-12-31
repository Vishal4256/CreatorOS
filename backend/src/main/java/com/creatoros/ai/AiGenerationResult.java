package com.creatoros.ai;

import java.time.Instant;

/**
 * Provider-agnostic generation output returned by an {@link AiProvider}.
 */
public record AiGenerationResult(
        String text,
        String provider,
        String model,
        Instant generatedAt
) {
}
