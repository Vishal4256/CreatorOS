package com.creatoros.agent;

import com.creatoros.agent.AgentArtifacts.PlannedStep;
import com.creatoros.agent.AgentArtifacts.ScriptDraftOutput;
import com.creatoros.agent.AgentExecutionContext.ScriptReferenceSnapshot;
import com.creatoros.ai.AiGenerationCommand;
import com.creatoros.ai.AiGenerationResult;
import com.creatoros.ai.AiProvider;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

/**
 * Shared structured-JSON execution and prompt context serialization helper for agents.
 */
@Component
public class AgentJsonSupport {

    private final ObjectMapper objectMapper;

    public AgentJsonSupport(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public <T> ParsedJsonResult<T> executeStructured(
            AiProvider aiProvider,
            AgentRole role,
            String systemInstruction,
            String userInput,
            double temperature,
            int maxOutputTokens,
            Class<T> responseType
    ) {
        AiGenerationResult result = aiProvider.generate(new AiGenerationCommand(
                systemInstruction,
                userInput,
                temperature,
                maxOutputTokens,
                "application/json"
        ));

        String cleanedJson = AgentPromptSanitizer.stripJsonCodeFences(result.text());
        if (cleanedJson.isEmpty()) {
            throw new AgentOutputValidationException(
                    role.getDisplayName() + " returned an empty response."
            );
        }

        T parsed;
        try {
            parsed = objectMapper.readValue(cleanedJson, responseType);
        } catch (Exception ex) {
            throw new AgentOutputValidationException(
                    role.getDisplayName() + " returned invalid JSON that could not be parsed.",
                    ex
            );
        }

        if (parsed == null) {
            throw new AgentOutputValidationException(
                    role.getDisplayName() + " returned null structured output."
            );
        }

        return new ParsedJsonResult<>(parsed, result.model(), serialize(parsed, role));
    }

    public String serialize(Object value, AgentRole role) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception ex) {
            throw new AgentOutputValidationException(
                    "Unable to serialize structured output from " + role.getDisplayName() + ".",
                    ex
            );
        }
    }

    public void appendCommonContext(StringBuilder out, AgentExecutionContext context, boolean includeReferenceScript) {
        out.append("<project_context>\n");
        AgentPromptSanitizer.appendXmlField(out, "project_title", context.projectTitle());
        AgentPromptSanitizer.appendXmlField(out, "category", context.projectCategory());
        AgentPromptSanitizer.appendXmlField(out, "format", context.projectFormat());
        AgentPromptSanitizer.appendXmlField(out, "production_stage",
                context.projectStatus() != null ? context.projectStatus().name() : null);
        AgentPromptSanitizer.appendXmlField(out, "notes", context.projectNotes());
        out.append("</project_context>\n\n");

        out.append("<creator_goal>\n")
                .append(AgentPromptSanitizer.sanitizeTagContent(context.goal()))
                .append("\n</creator_goal>\n\n");

        if (includeReferenceScript && context.referenceScript() != null) {
            ScriptReferenceSnapshot ref = context.referenceScript();
            appendScriptSections(
                    out,
                    "reference_script",
                    ref.title(),
                    ref.hook(),
                    ref.introduction(),
                    ref.mainContent(),
                    ref.conclusion(),
                    ref.callToAction()
            );
        }
    }

    /**
     * Appends Manager plan, Research/Idea summaries, and generated/reference script sections
     * cleanly for downstream packaging specialists without duplicating scripts.
     */
    public void appendPackagingContext(StringBuilder out, AgentExecutionContext context) {
        boolean useGeneratedScript = context.scriptDraft() != null;
        appendCommonContext(out, context, !useGeneratedScript);

        if (context.managerPlan() != null) {
            out.append("<manager_direction>\n");
            AgentPromptSanitizer.appendXmlField(out, "interpreted_goal", context.managerPlan().interpretedGoal());
            AgentPromptSanitizer.appendXmlField(out, "target_audience", context.managerPlan().targetAudience());
            AgentPromptSanitizer.appendXmlField(out, "creative_direction", context.managerPlan().creativeDirection());
            PlannedStep step = context.currentPlanStep();
            if (step != null) {
                AgentPromptSanitizer.appendXmlField(out, "step_objective", step.stepObjective());
                AgentPromptSanitizer.appendXmlField(out, "focus_notes", step.focusNotes());
            }
            out.append("</manager_direction>\n\n");
        }

        if (context.researchOutput() != null) {
            out.append("<research_summary>\n");
            AgentPromptSanitizer.appendXmlField(out, "target_audience", context.researchOutput().targetAudience());
            AgentPromptSanitizer.appendXmlField(out, "core_problem", context.researchOutput().coreProblemStatement());
            AgentPromptSanitizer.appendXmlField(
                    out,
                    "talking_points",
                    String.join("; ", context.researchOutput().keyTalkingPoints())
            );
            out.append("</research_summary>\n\n");
        }

        if (context.ideaOutput() != null) {
            String ideaJson = serialize(context.ideaOutput().recommendedConcept(), AgentRole.IDEA);
            out.append("<selected_idea>\n")
                    .append(AgentPromptSanitizer.sanitizeTagContent(ideaJson))
                    .append("\n</selected_idea>\n\n");
        }

        if (useGeneratedScript) {
            ScriptDraftOutput draft = context.scriptDraft();
            appendScriptSections(
                    out,
                    "script_draft",
                    draft.title(),
                    draft.hook(),
                    draft.introduction(),
                    draft.mainContent(),
                    draft.conclusion(),
                    draft.callToAction()
            );
        }
    }

    private void appendScriptSections(
            StringBuilder out,
            String tagName,
            String title,
            String hook,
            String introduction,
            String mainContent,
            String conclusion,
            String callToAction
    ) {
        out.append('<').append(tagName).append(">\n");
        AgentPromptSanitizer.appendXmlField(out, "title", title);
        AgentPromptSanitizer.appendXmlField(out, "hook", AgentPromptSanitizer.truncate(hook, 1000));
        AgentPromptSanitizer.appendXmlField(out, "introduction",
                AgentPromptSanitizer.truncate(introduction, 1200));
        AgentPromptSanitizer.appendXmlField(out, "main_content",
                AgentPromptSanitizer.truncate(mainContent, 3000));
        AgentPromptSanitizer.appendXmlField(out, "conclusion",
                AgentPromptSanitizer.truncate(conclusion, 1000));
        AgentPromptSanitizer.appendXmlField(out, "call_to_action",
                AgentPromptSanitizer.truncate(callToAction, 600));
        out.append("</").append(tagName).append(">\n\n");
    }

    public record ParsedJsonResult<T>(
            T parsed,
            String model,
            String canonicalJson
    ) {
    }
}
