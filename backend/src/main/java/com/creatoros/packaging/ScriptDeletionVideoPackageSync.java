package com.creatoros.packaging;

import com.creatoros.script.ScriptDeletingEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * Clears {@code linkedScriptId} cleanly on a project's {@link VideoPackage} if the linked script
 * is deleted from Studio.
 */
@Component
public class ScriptDeletionVideoPackageSync {

    private final VideoPackageRepository videoPackageRepository;

    public ScriptDeletionVideoPackageSync(VideoPackageRepository videoPackageRepository) {
        this.videoPackageRepository = videoPackageRepository;
    }

    @EventListener
    public void onScriptDeleting(ScriptDeletingEvent event) {
        videoPackageRepository.clearLinkedScript(event.projectId(), event.scriptId());
        videoPackageRepository.flush();
    }
}
