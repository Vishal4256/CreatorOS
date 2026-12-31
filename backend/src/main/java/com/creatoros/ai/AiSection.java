package com.creatoros.ai;

import java.util.EnumSet;
import java.util.Set;

/**
 * Script sections supporting independent AI assistance and their allowed actions.
 */
public enum AiSection {
    TITLE(
            "Script Title",
            160,
            120,
            EnumSet.of(AiAction.GENERATE, AiAction.IMPROVE, AiAction.REWRITE)
    ),
    HOOK(
            "Hook",
            10000,
            700,
            EnumSet.of(AiAction.GENERATE, AiAction.IMPROVE, AiAction.EXPAND)
    ),
    INTRODUCTION(
            "Introduction",
            20000,
            900,
            EnumSet.of(AiAction.GENERATE, AiAction.IMPROVE, AiAction.EXPAND)
    ),
    MAIN_CONTENT(
            "Main Content",
            50000,
            2600,
            EnumSet.of(AiAction.GENERATE, AiAction.IMPROVE, AiAction.SHORTEN)
    ),
    CONCLUSION(
            "Conclusion",
            20000,
            800,
            EnumSet.of(AiAction.GENERATE, AiAction.IMPROVE, AiAction.REWRITE)
    ),
    CALL_TO_ACTION(
            "Call to Action",
            10000,
            600,
            EnumSet.of(AiAction.GENERATE, AiAction.IMPROVE, AiAction.REWRITE)
    );

    private final String displayName;
    private final int maxLength;
    private final int maxOutputTokens;
    private final Set<AiAction> allowedActions;

    AiSection(String displayName, int maxLength, int maxOutputTokens, Set<AiAction> allowedActions) {
        this.displayName = displayName;
        this.maxLength = maxLength;
        this.maxOutputTokens = maxOutputTokens;
        this.allowedActions = Set.copyOf(allowedActions);
    }

    public String getDisplayName() {
        return displayName;
    }

    public int getMaxLength() {
        return maxLength;
    }

    public int getMaxOutputTokens() {
        return maxOutputTokens;
    }

    public Set<AiAction> getAllowedActions() {
        return allowedActions;
    }

    public boolean supports(AiAction action) {
        return action != null && allowedActions.contains(action);
    }
}
