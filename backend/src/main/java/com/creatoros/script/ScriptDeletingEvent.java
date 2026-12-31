package com.creatoros.script;

/**
 * Transactional domain event emitted immediately before deleting a persisted Script
 * so dependent modules can clear stale script references cleanly.
 */
public record ScriptDeletingEvent(Long projectId, Long scriptId) {
}
