package com.creatoros.packaging;

import com.creatoros.project.ProjectDeletingEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * Deletes project-owned video packages cleanly before a parent Project row is removed.
 */
@Component
public class ProjectDeletionVideoPackageCleanup {

    private final VideoPackageRepository videoPackageRepository;

    public ProjectDeletionVideoPackageCleanup(VideoPackageRepository videoPackageRepository) {
        this.videoPackageRepository = videoPackageRepository;
    }

    @EventListener
    public void onProjectDeleting(ProjectDeletingEvent event) {
        videoPackageRepository.deleteByProjectId(event.projectId());
        videoPackageRepository.flush();
    }
}
