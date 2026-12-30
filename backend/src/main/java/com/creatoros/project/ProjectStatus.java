package com.creatoros.project;

/**
 * Production lifecycle stages for persisted CreatorOS video projects.
 * Existing Milestone 1 enum names remain unchanged for database compatibility.
 */
public enum ProjectStatus {
    IDEA,
    RESEARCH,
    SCRIPTING,
    STORYBOARD,
    VISUAL_PRODUCTION,
    VOICEOVER,
    EDITING,
    PACKAGING,
    READY_TO_PUBLISH,
    PUBLISHED
}
