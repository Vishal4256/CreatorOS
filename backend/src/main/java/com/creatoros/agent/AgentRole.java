package com.creatoros.agent;

/**
 * Registered CreatorOS specialized AI agent roles across Milestone 4 and upcoming phases.
 */
public enum AgentRole {
    MANAGER(
            "AI Manager Agent",
            "Goal & Workflow Coordinator",
            "Interprets the creator goal, plans active specialist execution order, and coordinates context handoffs.",
            "PHASE_4A",
            true
    ),
    RESEARCH(
            "Research Agent",
            "Topic & Audience Research",
            "Generates structured audience questions, content angles, key points, misconceptions, and verification checks.",
            "PHASE_4A",
            true
    ),
    IDEA(
            "Idea Agent",
            "Video Concept Architect",
            "Synthesizes 3-5 structured video concepts grounded in research and recommends a primary direction.",
            "PHASE_4A",
            true
    ),
    SCRIPT(
            "Script Agent",
            "6-Section Script Writer",
            "Produces a complete six-section YouTube script artifact ready for manual review and Studio promotion.",
            "PHASE_4A",
            true
    ),
    HOOK(
            "Hook Agent",
            "Audience Attention Specialist",
            "Generates multi-style opening hooks and improves existing hooks with visual cues and retention rationale.",
            "PHASE_4B",
            true
    ),
    TITLE(
            "Title Agent",
            "Title Packaging Specialist",
            "Generates diverse, non-misleading YouTube title candidates with clear audience-framing rationale.",
            "PHASE_4B",
            true
    ),
    SEO(
            "SEO Agent",
            "Description & Metadata Specialist",
            "Drafts YouTube descriptions, topic keywords, tags, hashtags, and outline beats from actual script content.",
            "PHASE_4B",
            true
    ),
    THUMBNAIL(
            "Thumbnail Agent",
            "Visual Concept Planner",
            "Creates thumbnail concepts, overlay text, composition guidance, and image-generation prompts (prompt only).",
            "PHASE_4B",
            true
    ),
    ANALYTICS(
            "Analytics Agent",
            "Channel Performance Analyst",
            "Requires Milestone 6 YouTube integration for real channel metrics.",
            "MILESTONE_6",
            false
    );

    private final String displayName;
    private final String specialty;
    private final String description;
    private final String phase;
    private final boolean implemented;

    AgentRole(
            String displayName,
            String specialty,
            String description,
            String phase,
            boolean implemented
    ) {
        this.displayName = displayName;
        this.specialty = specialty;
        this.description = description;
        this.phase = phase;
        this.implemented = implemented;
    }

    public String getDisplayName() {
        return displayName;
    }

    public String getSpecialty() {
        return specialty;
    }

    public String getDescription() {
        return description;
    }

    public String getPhase() {
        return phase;
    }

    public boolean isImplemented() {
        return implemented;
    }

    public boolean isImplementedInPhase4A() {
        return implemented && "PHASE_4A".equals(phase);
    }
}
