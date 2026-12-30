package com.creatoros.script;

import com.creatoros.project.ProjectDeletingEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * Deletes project-owned scripts cleanly before a parent Project row is removed.
 */
@Component
public class ProjectDeletionScriptCleanup {

    private final ScriptRepository scriptRepository;

    public ProjectDeletionScriptCleanup(ScriptRepository scriptRepository) {
        this.scriptRepository = scriptRepository;
    }

    @EventListener
    public void onProjectDeleting(ProjectDeletingEvent event) {
        scriptRepository.deleteByProjectId(event.projectId());
        scriptRepository.flush();
    }
}
