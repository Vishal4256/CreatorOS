package com.creatoros.agent;

import com.creatoros.agent.AgentArtifacts.HookOutput;
import com.creatoros.agent.AgentArtifacts.HookTaskMode;
import com.creatoros.agent.AgentArtifacts.IdeaOutput;
import com.creatoros.agent.AgentArtifacts.ManagerPlanOutput;
import com.creatoros.agent.AgentArtifacts.PlannedStep;
import com.creatoros.agent.AgentArtifacts.ResearchOutput;
import com.creatoros.agent.AgentArtifacts.ScriptDraftOutput;
import com.creatoros.agent.AgentArtifacts.TitleOutput;
import com.creatoros.project.ProjectStatus;

/**
 * Immutable per-step execution context passed into specialized agents outside database transactions.
 */
public record AgentExecutionContext(
        Long runId,
        Long projectId,
        String projectTitle,
        String projectCategory,
        String projectFormat,
        String projectNotes,
        ProjectStatus projectStatus,
        AgentWorkflowMode workflowMode,
        String goal,
        ScriptReferenceSnapshot referenceScript,
        ManagerPlanOutput managerPlan,
        PlannedStep currentPlanStep,
        ResearchOutput researchOutput,
        IdeaOutput ideaOutput,
        ScriptDraftOutput scriptDraft,
        HookOutput hookOutput,
        TitleOutput titleOutput,
        HookTaskMode hookTaskMode,
        String existingHook,
        String preferredStyle
) {
    public AgentExecutionContext(
            Long runId,
            Long projectId,
            String projectTitle,
            String projectCategory,
            String projectFormat,
            String projectNotes,
            ProjectStatus projectStatus,
            AgentWorkflowMode workflowMode,
            String goal,
            ScriptReferenceSnapshot referenceScript,
            ManagerPlanOutput managerPlan,
            PlannedStep currentPlanStep,
            ResearchOutput researchOutput,
            IdeaOutput ideaOutput
    ) {
        this(
                runId,
                projectId,
                projectTitle,
                projectCategory,
                projectFormat,
                projectNotes,
                projectStatus,
                workflowMode,
                goal,
                referenceScript,
                managerPlan,
                currentPlanStep,
                researchOutput,
                ideaOutput,
                null,
                null,
                null,
                HookTaskMode.AUTO,
                null,
                null
        );
    }

    public record ScriptReferenceSnapshot(
            Long id,
            String title,
            String hook,
            String introduction,
            String mainContent,
            String conclusion,
            String callToAction
    ) {
    }

    public AgentExecutionContext withManagerPlan(ManagerPlanOutput nextManagerPlan) {
        return new AgentExecutionContext(
                runId, projectId, projectTitle, projectCategory, projectFormat, projectNotes,
                projectStatus, workflowMode, goal, referenceScript, nextManagerPlan, currentPlanStep,
                researchOutput, ideaOutput, scriptDraft, hookOutput, titleOutput,
                hookTaskMode, existingHook, preferredStyle
        );
    }

    public AgentExecutionContext forStep(PlannedStep step) {
        return new AgentExecutionContext(
                runId, projectId, projectTitle, projectCategory, projectFormat, projectNotes,
                projectStatus, workflowMode, goal, referenceScript, managerPlan, step,
                researchOutput, ideaOutput, scriptDraft, hookOutput, titleOutput,
                hookTaskMode, existingHook, preferredStyle
        );
    }

    public AgentExecutionContext withResearchOutput(ResearchOutput nextResearchOutput) {
        return new AgentExecutionContext(
                runId, projectId, projectTitle, projectCategory, projectFormat, projectNotes,
                projectStatus, workflowMode, goal, referenceScript, managerPlan, currentPlanStep,
                nextResearchOutput, ideaOutput, scriptDraft, hookOutput, titleOutput,
                hookTaskMode, existingHook, preferredStyle
        );
    }

    public AgentExecutionContext withIdeaOutput(IdeaOutput nextIdeaOutput) {
        return new AgentExecutionContext(
                runId, projectId, projectTitle, projectCategory, projectFormat, projectNotes,
                projectStatus, workflowMode, goal, referenceScript, managerPlan, currentPlanStep,
                researchOutput, nextIdeaOutput, scriptDraft, hookOutput, titleOutput,
                hookTaskMode, existingHook, preferredStyle
        );
    }

    public AgentExecutionContext withScriptDraft(ScriptDraftOutput nextScriptDraft) {
        return new AgentExecutionContext(
                runId, projectId, projectTitle, projectCategory, projectFormat, projectNotes,
                projectStatus, workflowMode, goal, referenceScript, managerPlan, currentPlanStep,
                researchOutput, ideaOutput, nextScriptDraft, hookOutput, titleOutput,
                hookTaskMode, existingHook, preferredStyle
        );
    }

    public AgentExecutionContext withHookOutput(HookOutput nextHookOutput) {
        return new AgentExecutionContext(
                runId, projectId, projectTitle, projectCategory, projectFormat, projectNotes,
                projectStatus, workflowMode, goal, referenceScript, managerPlan, currentPlanStep,
                researchOutput, ideaOutput, scriptDraft, nextHookOutput, titleOutput,
                hookTaskMode, existingHook, preferredStyle
        );
    }

    public AgentExecutionContext withTitleOutput(TitleOutput nextTitleOutput) {
        return new AgentExecutionContext(
                runId, projectId, projectTitle, projectCategory, projectFormat, projectNotes,
                projectStatus, workflowMode, goal, referenceScript, managerPlan, currentPlanStep,
                researchOutput, ideaOutput, scriptDraft, hookOutput, nextTitleOutput,
                hookTaskMode, existingHook, preferredStyle
        );
    }

    public AgentExecutionContext withHookOptions(
            HookTaskMode nextHookTaskMode,
            String nextExistingHook,
            String nextPreferredStyle
    ) {
        return new AgentExecutionContext(
                runId, projectId, projectTitle, projectCategory, projectFormat, projectNotes,
                projectStatus, workflowMode, goal, referenceScript, managerPlan, currentPlanStep,
                researchOutput, ideaOutput, scriptDraft, hookOutput, titleOutput,
                nextHookTaskMode != null ? nextHookTaskMode : HookTaskMode.AUTO,
                nextExistingHook,
                nextPreferredStyle
        );
    }
}
