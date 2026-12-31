package com.creatoros.agent;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Typed JSON deliverable contracts and strict domain validators for Phase 4A and 4B agents.
 */
public final class AgentArtifacts {

    private static final Pattern HASHTAG_PATTERN = Pattern.compile("^#[\\p{L}\\p{N}_-]+$");

    private AgentArtifacts() {
    }

    public enum HookStyle {
        CONTRARIAN,
        CURIOSITY_GAP,
        PROBLEM_STAKES,
        STORY_OPENER,
        RESULT_FIRST
    }

    public enum HookTaskMode {
        GENERATE,
        IMPROVE,
        AUTO
    }

    public enum TitleApproach {
        CURIOSITY,
        CLEAR_OUTCOME,
        SEARCH_DISCOVERY,
        CONTRARIAN,
        TUTORIAL_DIRECT
    }

    public record PlannedStep(
            AgentRole agentRole,
            String stepObjective,
            String focusNotes
    ) {
    }

    public record ManagerPlanOutput(
            String interpretedGoal,
            String targetAudience,
            String creativeDirection,
            List<PlannedStep> steps
    ) {
        public void validate(AgentWorkflowMode mode, int maxStepsPerRun) {
            requireBoundedText(interpretedGoal, "Manager plan 'interpretedGoal'", 1, 500);
            requireBoundedText(targetAudience, "Manager plan 'targetAudience'", 1, 400);
            requireBoundedText(creativeDirection, "Manager plan 'creativeDirection'", 1, 1000);

            List<AgentRole> expectedSpecialists = mode.getAllowedSpecialists();
            int maxSpecialistBudget = Math.max(1, maxStepsPerRun - 1);
            if (steps == null || steps.isEmpty()) {
                throw new AgentOutputValidationException("Manager plan returned zero specialist execution steps.");
            }
            if (steps.size() > maxSpecialistBudget) {
                throw new AgentOutputValidationException(
                        "Manager plan exceeded step budget (" + maxSpecialistBudget + " specialist steps)."
                );
            }
            if (steps.size() != expectedSpecialists.size()) {
                throw new AgentOutputValidationException(
                        "Manager plan step count (" + steps.size() + ") does not match workflow "
                                + mode.name() + " (" + expectedSpecialists.size() + ")."
                );
            }

            Set<AgentRole> seen = new HashSet<>();
            for (int i = 0; i < steps.size(); i++) {
                PlannedStep step = steps.get(i);
                if (step == null || step.agentRole() == null) {
                    throw new AgentOutputValidationException("Manager plan step " + (i + 1) + " is missing agentRole.");
                }
                if (!step.agentRole().isImplemented() || step.agentRole() == AgentRole.MANAGER) {
                    throw new AgentOutputValidationException(
                            "Manager plan included unsupported agent role: " + step.agentRole()
                    );
                }
                AgentRole expectedRole = expectedSpecialists.get(i);
                if (step.agentRole() != expectedRole) {
                    throw new AgentOutputValidationException(
                            "Manager plan step " + (i + 1) + " must be " + expectedRole
                                    + " for workflow " + mode.name() + ", got " + step.agentRole() + "."
                    );
                }
                if (!seen.add(step.agentRole())) {
                    throw new AgentOutputValidationException(
                            "Manager plan contains duplicate agent role: " + step.agentRole()
                    );
                }
                requireBoundedText(step.stepObjective(), "stepObjective for " + step.agentRole(), 1, 500);
                requireOptionalBoundedText(step.focusNotes(), "focusNotes for " + step.agentRole(), 600);
            }
        }
    }

    public record ResearchOutput(
            String targetAudience,
            String coreProblemStatement,
            List<String> audienceQuestions,
            List<String> contentAngles,
            List<String> keyTalkingPoints,
            List<String> commonMisconceptions,
            List<String> claimsToVerify
    ) {
        public void validate() {
            requireBoundedText(targetAudience, "Research 'targetAudience'", 1, 600);
            requireBoundedText(coreProblemStatement, "Research 'coreProblemStatement'", 1, 800);
            requireBoundedList(audienceQuestions, "Research 'audienceQuestions'", 2, 8, 350);
            requireBoundedList(contentAngles, "Research 'contentAngles'", 2, 6, 400);
            requireBoundedList(keyTalkingPoints, "Research 'keyTalkingPoints'", 3, 10, 500);
            requireBoundedList(commonMisconceptions, "Research 'commonMisconceptions'", 1, 6, 400);
            requireBoundedList(claimsToVerify, "Research 'claimsToVerify'", 1, 8, 400);
        }
    }

    public record VideoConcept(
            String workingTitle,
            String viewerPromise,
            String uniqueAngle,
            String formatFit,
            List<String> outlineBeats
    ) {
        public void validate(int index) {
            String prefix = "Idea concept #" + (index + 1) + " ";
            requireBoundedText(workingTitle, prefix + "'workingTitle'", 1, 160);
            requireBoundedText(viewerPromise, prefix + "'viewerPromise'", 1, 400);
            requireBoundedText(uniqueAngle, prefix + "'uniqueAngle'", 1, 500);
            requireBoundedText(formatFit, prefix + "'formatFit'", 1, 250);
            requireBoundedList(outlineBeats, prefix + "'outlineBeats'", 2, 7, 300);
        }
    }

    public record IdeaOutput(
            String selectionRationale,
            Integer recommendedConceptIndex,
            List<VideoConcept> concepts
    ) {
        public void validate() {
            requireBoundedText(selectionRationale, "Idea 'selectionRationale'", 1, 1000);
            if (concepts == null || concepts.size() < 3 || concepts.size() > 5) {
                throw new AgentOutputValidationException("Idea agent must return between 3 and 5 video concepts.");
            }
            if (recommendedConceptIndex == null
                    || recommendedConceptIndex < 0
                    || recommendedConceptIndex >= concepts.size()) {
                throw new AgentOutputValidationException(
                        "Idea 'recommendedConceptIndex' must point to a valid concept index."
                );
            }
            for (int i = 0; i < concepts.size(); i++) {
                VideoConcept concept = concepts.get(i);
                if (concept == null) {
                    throw new AgentOutputValidationException("Idea concept #" + (i + 1) + " is null.");
                }
                concept.validate(i);
            }
        }

        public VideoConcept recommendedConcept() {
            return concepts.get(recommendedConceptIndex);
        }
    }

    public record ScriptDraftOutput(
            String title,
            String hook,
            String introduction,
            String mainContent,
            String conclusion,
            String callToAction,
            String productionNotes
    ) {
        public void validate() {
            requireBoundedText(title, "Script 'title'", 1, 160);
            requireBoundedText(hook, "Script 'hook'", 1, 10000);
            requireBoundedText(introduction, "Script 'introduction'", 1, 20000);
            requireBoundedText(mainContent, "Script 'mainContent'", 1, 50000);
            requireBoundedText(conclusion, "Script 'conclusion'", 1, 20000);
            requireBoundedText(callToAction, "Script 'callToAction'", 1, 10000);
            requireOptionalBoundedText(productionNotes, "Script 'productionNotes'", 2000);
        }
    }

    public record HookVariation(
            HookStyle style,
            String hookText,
            String openingVisualCue,
            String retentionRationale
    ) {
        public void validate(int index) {
            String prefix = "Hook variation #" + (index + 1) + " ";
            if (style == null) {
                throw new AgentOutputValidationException(prefix + "'style' is required.");
            }
            requireBoundedText(hookText, prefix + "'hookText'", 1, 2000);
            requireBoundedText(openingVisualCue, prefix + "'openingVisualCue'", 1, 400);
            requireBoundedText(retentionRationale, prefix + "'retentionRationale'", 1, 500);
        }
    }

    public record HookOutput(
            String existingHookImproved,
            String improvementNotes,
            Integer recommendedIndex,
            List<HookVariation> variations
    ) {
        public void validate(HookTaskMode taskMode, boolean hasExistingHook) {
            HookTaskMode effectiveMode = taskMode != null ? taskMode : HookTaskMode.AUTO;
            if (effectiveMode == HookTaskMode.IMPROVE) {
                if (!hasExistingHook) {
                    throw new AgentOutputValidationException("HookAgent IMPROVE mode requires existing hook content.");
                }
                requireBoundedText(existingHookImproved, "Hook 'existingHookImproved'", 1, 2000);
                requireBoundedText(improvementNotes, "Hook 'improvementNotes'", 1, 600);
            } else {
                requireOptionalBoundedText(existingHookImproved, "Hook 'existingHookImproved'", 2000);
                requireOptionalBoundedText(improvementNotes, "Hook 'improvementNotes'", 600);
            }

            if (variations == null || variations.size() < 3 || variations.size() > 5) {
                throw new AgentOutputValidationException("Hook agent must return between 3 and 5 hook variations.");
            }
            if (recommendedIndex == null
                    || recommendedIndex < 0
                    || recommendedIndex >= variations.size()) {
                throw new AgentOutputValidationException(
                        "Hook 'recommendedIndex' must point to a valid hook variation."
                );
            }
            for (int i = 0; i < variations.size(); i++) {
                HookVariation variation = variations.get(i);
                if (variation == null) {
                    throw new AgentOutputValidationException("Hook variation #" + (i + 1) + " is null.");
                }
                variation.validate(i);
            }
        }
    }

    public record TitleOption(
            String title,
            TitleApproach approach,
            String reasoning
    ) {
        public void validate(int index) {
            String prefix = "Title option #" + (index + 1) + " ";
            requireBoundedText(title, prefix + "'title'", 1, 160);
            if (approach == null) {
                throw new AgentOutputValidationException(prefix + "'approach' is required.");
            }
            requireBoundedText(reasoning, prefix + "'reasoning'", 1, 400);
        }
    }

    public record TitleOutput(
            Integer recommendedIndex,
            String selectionSummary,
            List<TitleOption> options
    ) {
        public void validate() {
            requireBoundedText(selectionSummary, "Title 'selectionSummary'", 1, 600);
            if (options == null || options.size() < 4 || options.size() > 6) {
                throw new AgentOutputValidationException("Title agent must return between 4 and 6 title options.");
            }
            if (recommendedIndex == null
                    || recommendedIndex < 0
                    || recommendedIndex >= options.size()) {
                throw new AgentOutputValidationException(
                        "Title 'recommendedIndex' must point to a valid title option."
                );
            }
            for (int i = 0; i < options.size(); i++) {
                TitleOption option = options.get(i);
                if (option == null) {
                    throw new AgentOutputValidationException("Title option #" + (i + 1) + " is null.");
                }
                option.validate(i);
            }
        }
    }

    public record SeoOutput(
            String description,
            List<String> keywords,
            List<String> tags,
            List<String> hashtags,
            List<String> suggestedSectionTopics,
            String metadataRationale,
            String telemetryNotice
    ) {
        public void validate() {
            requireBoundedText(description, "SEO 'description'", 1, 5000);
            requireBoundedList(keywords, "SEO 'keywords'", 4, 10, 60);
            requireBoundedList(tags, "SEO 'tags'", 5, 15, 60);
            requireBoundedList(hashtags, "SEO 'hashtags'", 2, 5, 40);
            for (int i = 0; i < hashtags.size(); i++) {
                String tag = hashtags.get(i).trim();
                if (!HASHTAG_PATTERN.matcher(tag).matches()) {
                    throw new AgentOutputValidationException(
                            "SEO 'hashtags[" + i + "]' must start with # and contain no spaces."
                    );
                }
            }
            requireBoundedList(suggestedSectionTopics, "SEO 'suggestedSectionTopics'", 3, 8, 160);
            requireBoundedText(metadataRationale, "SEO 'metadataRationale'", 1, 600);
            requireOptionalBoundedText(telemetryNotice, "SEO 'telemetryNotice'", 400);
        }
    }

    public record ThumbnailConcept(
            String conceptName,
            String overlayText,
            String visualComposition,
            String colorAndTypographyDirection,
            String attentionRationale,
            String imageGenerationPrompt
    ) {
        public void validate(int index) {
            String prefix = "Thumbnail concept #" + (index + 1) + " ";
            requireBoundedText(conceptName, prefix + "'conceptName'", 1, 160);
            requireBoundedText(overlayText, prefix + "'overlayText'", 1, 80);
            requireBoundedText(visualComposition, prefix + "'visualComposition'", 1, 600);
            requireBoundedText(colorAndTypographyDirection, prefix + "'colorAndTypographyDirection'", 1, 500);
            requireBoundedText(attentionRationale, prefix + "'attentionRationale'", 1, 400);
            requireBoundedText(imageGenerationPrompt, prefix + "'imageGenerationPrompt'", 1, 1500);
        }
    }

    public record ThumbnailOutput(
            Integer recommendedIndex,
            String designNotes,
            List<ThumbnailConcept> concepts
    ) {
        public void validate() {
            requireBoundedText(designNotes, "Thumbnail 'designNotes'", 1, 600);
            if (concepts == null || concepts.size() < 3 || concepts.size() > 4) {
                throw new AgentOutputValidationException("Thumbnail agent must return between 3 and 4 concepts.");
            }
            if (recommendedIndex == null
                    || recommendedIndex < 0
                    || recommendedIndex >= concepts.size()) {
                throw new AgentOutputValidationException(
                        "Thumbnail 'recommendedIndex' must point to a valid thumbnail concept."
                );
            }
            for (int i = 0; i < concepts.size(); i++) {
                ThumbnailConcept concept = concepts.get(i);
                if (concept == null) {
                    throw new AgentOutputValidationException("Thumbnail concept #" + (i + 1) + " is null.");
                }
                concept.validate(i);
            }
        }
    }

    private static void requireBoundedText(String value, String fieldName, int minLen, int maxLen) {
        if (value == null || value.isBlank()) {
            throw new AgentOutputValidationException(fieldName + " is required and cannot be blank.");
        }
        int len = value.trim().length();
        if (len < minLen || len > maxLen) {
            throw new AgentOutputValidationException(
                    fieldName + " length (" + len + ") must be between " + minLen + " and " + maxLen + " characters."
            );
        }
    }

    private static void requireOptionalBoundedText(String value, String fieldName, int maxLen) {
        if (value == null || value.isBlank()) {
            return;
        }
        if (value.trim().length() > maxLen) {
            throw new AgentOutputValidationException(
                    fieldName + " must be " + maxLen + " characters or fewer."
            );
        }
    }

    private static void requireBoundedList(
            List<String> items,
            String fieldName,
            int minItems,
            int maxItems,
            int maxItemLen
    ) {
        if (items == null || items.size() < minItems || items.size() > maxItems) {
            throw new AgentOutputValidationException(
                    fieldName + " must contain between " + minItems + " and " + maxItems + " items."
            );
        }
        for (int i = 0; i < items.size(); i++) {
            requireBoundedText(items.get(i), fieldName + "[" + i + "]", 1, maxItemLen);
        }
    }
}
