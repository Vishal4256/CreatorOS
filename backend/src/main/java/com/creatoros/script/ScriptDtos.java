package com.creatoros.script;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;

/**
 * Request and response DTOs for project-scoped script endpoints.
 */
public final class ScriptDtos {

    private ScriptDtos() {
    }

    public record CreateScriptRequest(
            @NotBlank(message = "Script title is required.")
            @Size(max = 160, message = "Script title must be 160 characters or fewer.")
            String title,

            @Size(max = 10000, message = "Hook must be 10,000 characters or fewer.")
            String hook,

            @Size(max = 20000, message = "Introduction must be 20,000 characters or fewer.")
            String introduction,

            @Size(max = 50000, message = "Main content must be 50,000 characters or fewer.")
            String mainContent,

            @Size(max = 20000, message = "Conclusion must be 20,000 characters or fewer.")
            String conclusion,

            @Size(max = 10000, message = "Call to action must be 10,000 characters or fewer.")
            String callToAction
    ) {
    }

    public record UpdateScriptRequest(
            @NotNull(message = "Script version is required to save changes.")
            Long version,

            @Pattern(regexp = ".*\\S.*", message = "Script title cannot be blank.")
            @Size(max = 160, message = "Script title must be 160 characters or fewer.")
            String title,

            @Size(max = 10000, message = "Hook must be 10,000 characters or fewer.")
            String hook,

            @Size(max = 20000, message = "Introduction must be 20,000 characters or fewer.")
            String introduction,

            @Size(max = 50000, message = "Main content must be 50,000 characters or fewer.")
            String mainContent,

            @Size(max = 20000, message = "Conclusion must be 20,000 characters or fewer.")
            String conclusion,

            @Size(max = 10000, message = "Call to action must be 10,000 characters or fewer.")
            String callToAction
    ) {
    }

    public record ScriptResponse(
            Long id,
            Long projectId,
            Long version,
            String title,
            String hook,
            String introduction,
            String mainContent,
            String conclusion,
            String callToAction,
            Instant createdAt,
            Instant updatedAt
    ) {
        public static ScriptResponse from(Script script) {
            return new ScriptResponse(
                    script.getId(),
                    script.getProject().getId(),
                    script.getVersion(),
                    script.getTitle(),
                    script.getHook(),
                    script.getIntroduction(),
                    script.getMainContent(),
                    script.getConclusion(),
                    script.getCallToAction(),
                    script.getCreatedAt(),
                    script.getUpdatedAt()
            );
        }
    }
}
