package com.creatoros.agent;

import java.util.List;

/**
 * Supported multi-agent coordination presets across Phase 4A and Phase 4B.
 */
public enum AgentWorkflowMode {
    FULL_PIPELINE(
            "Full Core Pipeline",
            "AI Manager coordinates Research -> Idea -> Script sequentially.",
            List.of(AgentRole.RESEARCH, AgentRole.IDEA, AgentRole.SCRIPT),
            true
    ),
    RESEARCH_ONLY(
            "Research Brief",
            "AI Manager executes Research Agent for structured angles and claims-to-verify checks.",
            List.of(AgentRole.RESEARCH),
            true
    ),
    RESEARCH_AND_IDEA(
            "Research to Idea",
            "AI Manager executes Research followed by Idea concept selection.",
            List.of(AgentRole.RESEARCH, AgentRole.IDEA),
            true
    ),
    SCRIPT_FROM_CONTEXT(
            "Direct Script Draft",
            "AI Manager executes Script Agent directly using project context and optional reference script.",
            List.of(AgentRole.SCRIPT),
            true
    ),
    COMPLETE_PACKAGE(
            "Complete Video Package",
            "AI Manager coordinates Research, Idea, Script, Hook, Title, SEO, and Thumbnail agents sequentially.",
            List.of(
                    AgentRole.RESEARCH,
                    AgentRole.IDEA,
                    AgentRole.SCRIPT,
                    AgentRole.HOOK,
                    AgentRole.TITLE,
                    AgentRole.SEO,
                    AgentRole.THUMBNAIL
            ),
            true
    ),
    PACKAGING_SUITE(
            "Packaging Suite from Script",
            "AI Manager coordinates Hook, Title, SEO, and Thumbnail agents using a selected Script and Project context.",
            List.of(AgentRole.HOOK, AgentRole.TITLE, AgentRole.SEO, AgentRole.THUMBNAIL),
            true
    ),
    HOOK_OPTIMIZER(
            "Hook Workshop",
            "AI Manager runs Hook Agent to generate opening hooks or improve an existing hook.",
            List.of(AgentRole.HOOK),
            true
    ),
    TITLE_WORKSHOP(
            "Title Packaging",
            "AI Manager runs Title Agent to generate audience-focused YouTube title candidates.",
            List.of(AgentRole.TITLE),
            true
    ),
    SEO_METADATA(
            "SEO & Metadata",
            "AI Manager runs SEO Agent to draft descriptions, keywords, tags, and hashtags from script content.",
            List.of(AgentRole.SEO),
            true
    ),
    THUMBNAIL_CONCEPTS(
            "Thumbnail Concepts",
            "AI Manager runs Thumbnail Agent to create visual directions, overlay text, and image-generation prompts.",
            List.of(AgentRole.THUMBNAIL),
            true
    );

    private final String label;
    private final String description;
    private final List<AgentRole> allowedSpecialists;
    private final boolean enabledInCurrentPhase;

    AgentWorkflowMode(
            String label,
            String description,
            List<AgentRole> allowedSpecialists,
            boolean enabledInCurrentPhase
    ) {
        this.label = label;
        this.description = description;
        this.allowedSpecialists = List.copyOf(allowedSpecialists);
        this.enabledInCurrentPhase = enabledInCurrentPhase;
    }

    public String getLabel() {
        return label;
    }

    public String getDescription() {
        return description;
    }

    public List<AgentRole> getAllowedSpecialists() {
        return allowedSpecialists;
    }

    public boolean isEnabledInCurrentPhase() {
        return enabledInCurrentPhase;
    }
}
