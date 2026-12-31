package com.creatoros.ai;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;

/**
 * Request and response DTOs for hybrid AI script assistance endpoints.
 */
public final class ScriptAiDtos {

    private ScriptAiDtos() {
    }

    public record ScriptContextSnapshot(
            @Size(max = 160, message = "Context title must be 160 characters or fewer.")
            String title,

            @Size(max = 10000, message = "Context hook must be 10,000 characters or fewer.")
            String hook,

            @Size(max = 20000, message = "Context introduction must be 20,000 characters or fewer.")
            String introduction,

            @Size(max = 50000, message = "Context main content must be 50,000 characters or fewer.")
            String mainContent,

            @Size(max = 20000, message = "Context conclusion must be 20,000 characters or fewer.")
            String conclusion,

            @Size(max = 10000, message = "Context call to action must be 10,000 characters or fewer.")
            String callToAction
    ) {
    }

    public record ScriptAiAssistRequest(
            Long scriptId,

            @NotNull(message = "Script section is required.")
            AiSection section,

            @NotNull(message = "AI action is required.")
            AiAction action,

            @Size(max = 50000, message = "Current content must be 50,000 characters or fewer.")
            String currentContent,

            @Valid
            ScriptContextSnapshot context,

            @Size(max = 500, message = "Custom guidance must be 500 characters or fewer.")
            String customInstruction
    ) {
    }

    public record ScriptAiAssistResponse(
            Long projectId,
            Long scriptId,
            AiSection section,
            AiAction action,
            String generatedText,
            String provider,
            String model,
            Instant generatedAt
    ) {
    }

    public record AiStatusResponse(
            boolean available,
            String provider,
            String model
    ) {
    }
}
