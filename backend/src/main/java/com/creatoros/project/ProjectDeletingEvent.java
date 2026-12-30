package com.creatoros.project;

/**
 * Transactional domain event emitted immediately before deleting a Project
 * so dependent modules can clean up child records without circular package dependencies.
 */
public record ProjectDeletingEvent(Long projectId) {
}
