package com.creatoros.agent;

/**
 * Prompt sanitization and text bounding helpers for multi-agent orchestration.
 */
public final class AgentPromptSanitizer {

    private AgentPromptSanitizer() {
    }

    public static String sanitizeTagContent(String raw) {
        if (raw == null) {
            return "";
        }
        return raw.replace("</", "< /").trim();
    }

    public static void appendXmlField(StringBuilder out, String label, String value) {
        if (value == null || value.isBlank()) {
            return;
        }
        out.append(label).append(": ").append(sanitizeTagContent(value)).append('\n');
    }

    public static String stripJsonCodeFences(String raw) {
        if (raw == null) {
            return "";
        }
        String trimmed = raw.trim();
        if (trimmed.startsWith("```")) {
            int firstNewline = trimmed.indexOf('\n');
            if (firstNewline > 0) {
                trimmed = trimmed.substring(firstNewline + 1);
            }
            if (trimmed.endsWith("```")) {
                trimmed = trimmed.substring(0, trimmed.length() - 3);
            }
        }
        return trimmed.trim();
    }

    public static String truncate(String raw, int maxLength) {
        if (raw == null) {
            return null;
        }
        String trimmed = raw.trim();
        if (trimmed.length() <= maxLength) {
            return trimmed;
        }
        return trimmed.substring(0, Math.max(0, maxLength - 3)).trim() + "...";
    }
}
