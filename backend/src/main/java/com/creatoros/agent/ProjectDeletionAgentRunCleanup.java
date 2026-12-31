package com.creatoros.agent;

import com.creatoros.project.ProjectDeletingEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * Deletes project-owned agent steps and runs cleanly before a parent Project row is removed.
 */
@Component
public class ProjectDeletionAgentRunCleanup {

    private final AgentStepRepository agentStepRepository;
    private final AgentRunRepository agentRunRepository;

    public ProjectDeletionAgentRunCleanup(
            AgentStepRepository agentStepRepository,
            AgentRunRepository agentRunRepository
    ) {
        this.agentStepRepository = agentStepRepository;
        this.agentRunRepository = agentRunRepository;
    }

    @EventListener
    public void onProjectDeleting(ProjectDeletingEvent event) {
        agentStepRepository.deleteByProjectId(event.projectId());
        agentRunRepository.deleteByProjectId(event.projectId());
        agentStepRepository.flush();
        agentRunRepository.flush();
    }
}
