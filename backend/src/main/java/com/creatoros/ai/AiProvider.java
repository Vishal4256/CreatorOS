package com.creatoros.ai;

/**
 * Abstraction for server-side LLM providers (Gemini in Milestone 3; Claude in future milestones).
 */
public interface AiProvider {

    String providerId();

    String providerDisplayName();

    boolean isConfigured();

    String modelName();

    AiGenerationResult generate(AiGenerationCommand command);
}
