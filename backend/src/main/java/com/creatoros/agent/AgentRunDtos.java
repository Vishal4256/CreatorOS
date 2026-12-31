package com.creatoros.agent;

import com.creatoros.agent.AgentArtifacts.HookTaskMode;
import com.creatoros.script.ScriptDtos.ScriptResponse;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * Request and response contracts for Milestone 4 Phase 4A multi-agent endpoints.
 */
public final class AgentRunDtos {

    private AgentRunDtos() {
    }

    public record AgentCatalogItem(
            AgentRole role,
            String displayName,
            String specialty,
            String description,
            String phase,
            AgentAvailability availability,
            String model
    ) {
    }

    public record AgentWorkflowOption(
            AgentWorkflowMode mode,
            String label,
            String description,
            List<AgentRole> specialistSequence
    ) {
    }

    public record AgentCatalogResponse(
            boolean executionAvailable,
            String provider,
            String model,
            List<AgentCatalogItem> agents,
            List<AgentWorkflowOption> workflows
    ) {
    }

    public record StartAgentRunRequest(
            @NotNull(message = "Workflow mode is required.")
            AgentWorkflowMode workflowMode,

            @NotBlank(message = "Production goal is required.")
            @Size(max = 2000, message = "Production goal must be 2,000 characters or fewer.")
            String goal,

            Long targetScriptId,

            HookTaskMode hookTaskMode,

            @Size(max = 10000, message = "Existing hook text must be 10,000 characters or fewer.")
            String existingHook,

            @Size(max = 200, message = "Preferred style must be 200 characters or fewer.")
            String preferredStyle
    ) {
        public StartAgentRunRequest(AgentWorkflowMode workflowMode, String goal, Long targetScriptId) {
            this(workflowMode, goal, targetScriptId, null, null, null);
        }
    }

    public record SaveRunToPackageRequest(
            Long expectedPackageVersion,

            Long linkedScriptId,

            Boolean useImprovedHook,

            @Min(value = 0, message = "Hook variation index must be zero or positive.")
            Integer hookVariationIndex,

            @Min(value = 0, message = "Title option index must be zero or positive.")
            Integer titleOptionIndex,

            Boolean importSeo,

            @Min(value = 0, message = "Thumbnail concept index must be zero or positive.")
            Integer thumbnailConceptIndex
    ) {
        @AssertTrue(message = "Choose either useImprovedHook or hookVariationIndex, not both.")
        public boolean isHookChoiceValid() {
            return !(Boolean.TRUE.equals(useImprovedHook) && hookVariationIndex != null);
        }

        @AssertTrue(message = "Select at least one deliverable to save to the video package.")
        public boolean hasAtLeastOneSelection() {
            return Boolean.TRUE.equals(useImprovedHook)
                    || hookVariationIndex != null
                    || titleOptionIndex != null
                    || Boolean.TRUE.equals(importSeo)
                    || thumbnailConceptIndex != null;
        }
    }

    public record ApplyAgentScriptRequest(
            @Size(max = 160, message = "Script title must be 160 characters or fewer.")
            String titleOverride
    ) {
    }

    public record ApplyAgentScriptResponse(
            Long runId,
            Long projectId,
            ScriptResponse script
    ) {
    }

    public record AgentStepResponse(
            Long id,
            int stepOrder,
            AgentRole agentRole,
            String agentName,
            AgentStepStatus status,
            String inputSummary,
            JsonNode output,
            String outputPreview,
            String model,
            Long durationMs,
            String errorMessage,
            Instant startedAt,
            Instant completedAt
    ) {
        public static AgentStepResponse from(AgentStep step, ObjectMapper objectMapper) {
            return new AgentStepResponse(
                    step.getId(),
                    step.getStepOrder(),
                    step.getAgentRole(),
                    step.getAgentRole().getDisplayName(),
                    step.getStatus(),
                    step.getInputSummary(),
                    parseJsonSafely(step.getOutputJson(), objectMapper),
                    step.getOutputPreview(),
                    step.getModel(),
                    step.getDurationMs(),
                    step.getErrorMessage(),
                    step.getStartedAt(),
                    step.getCompletedAt()
            );
        }
    }

    public record AgentRunResponse(
            Long id,
            Long version,
            Long projectId,
            String projectTitle,
            AgentWorkflowMode workflowMode,
            String goal,
            Long targetScriptId,
            Long appliedScriptId,
            AgentRunStatus status,
            boolean cancelRequested,
            JsonNode managerPlan,
            String finalSummary,
            String provider,
            String model,
            String errorMessage,
            Instant createdAt,
            Instant startedAt,
            Instant completedAt,
            Instant updatedAt,
            List<AgentStepResponse> steps
    ) {
        public static AgentRunResponse from(
                AgentRun run,
                List<AgentStep> steps,
                ObjectMapper objectMapper
        ) {
            List<AgentStepResponse> mappedSteps = steps.stream()
                    .map(step -> AgentStepResponse.from(step, objectMapper))
                    .toList();

            return new AgentRunResponse(
                    run.getId(),
                    run.getVersion(),
                    run.getProject().getId(),
                    run.getProject().getTitle(),
                    run.getWorkflowMode(),
                    run.getGoal(),
                    run.getTargetScriptId(),
                    run.getAppliedScriptId(),
                    run.getStatus(),
                    run.isCancelRequested(),
                    parseJsonSafely(run.getManagerPlanJson(), objectMapper),
                    run.getFinalSummary(),
                    run.getProvider(),
                    run.getModel(),
                    run.getErrorMessage(),
                    run.getCreatedAt(),
                    run.getStartedAt(),
                    run.getCompletedAt(),
                    run.getUpdatedAt(),
                    mappedSteps
            );
        }
    }

    public record AgentRunSummaryResponse(
            Long id,
            Long projectId,
            String projectTitle,
            AgentWorkflowMode workflowMode,
            String goalPreview,
            AgentRunStatus status,
            boolean cancelRequested,
            String provider,
            String model,
            Long appliedScriptId,
            Instant createdAt,
            Instant completedAt,
            Instant updatedAt
    ) {
        public static AgentRunSummaryResponse from(AgentRun run) {
            return new AgentRunSummaryResponse(
                    run.getId(),
                    run.getProject().getId(),
                    run.getProject().getTitle(),
                    run.getWorkflowMode(),
                    AgentPromptSanitizer.truncate(run.getGoal(), 160),
                    run.getStatus(),
                    run.isCancelRequested(),
                    run.getProvider(),
                    run.getModel(),
                    run.getAppliedScriptId(),
                    run.getCreatedAt(),
                    run.getCompletedAt(),
                    run.getUpdatedAt()
            );
        }
    }

    private static JsonNode parseJsonSafely(String rawJson, ObjectMapper objectMapper) {
        if (rawJson == null || rawJson.isBlank()) {
            return null;
        }
        try {
            return objectMapper.readTree(rawJson);
        } catch (Exception ex) {
            return null;
        }
    }
}
