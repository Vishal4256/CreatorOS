package com.creatoros.agent;

/**
 * Contract implemented by each active CreatorOS specialized agent.
 */
public interface SpecializedAgent {

    AgentRole role();

    AgentStepExecutionResult execute(AgentExecutionContext context, com.creatoros.ai.AiProvider aiProvider);

    record AgentStepExecutionResult(
            String inputSummary,
            String outputJson,
            String outputPreview,
            String model,
            Object parsedArtifact
    ) {
    }
}
