package com.creatoros.ai;

/**
 * Supported AI editing operations on script sections.
 */
public enum AiAction {
    GENERATE(false, "Generate"),
    IMPROVE(true, "Improve"),
    REWRITE(true, "Rewrite"),
    EXPAND(true, "Expand"),
    SHORTEN(true, "Shorten");

    private final boolean requiresExistingContent;
    private final String label;

    AiAction(boolean requiresExistingContent, String label) {
        this.requiresExistingContent = requiresExistingContent;
        this.label = label;
    }

    public boolean requiresExistingContent() {
        return requiresExistingContent;
    }

    public String getLabel() {
        return label;
    }
}
