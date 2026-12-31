package com.creatoros.ai;

/**
 * Provider-agnostic text generation command.
 */
public record AiGenerationCommand(
        String systemInstruction,
        String userInput,
        double temperature,
        int maxOutputTokens,
        String responseMimeType
) {
    public AiGenerationCommand(
            String systemInstruction,
            String userInput,
            double temperature,
            int maxOutputTokens
    ) {
        this(systemInstruction, userInput, temperature, maxOutputTokens, null);
    }
}
