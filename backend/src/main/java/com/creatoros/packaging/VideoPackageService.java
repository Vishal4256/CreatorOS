package com.creatoros.packaging;

import com.creatoros.common.ConflictException;
import com.creatoros.packaging.VideoPackageDtos.CreateVideoPackageRequest;
import com.creatoros.packaging.VideoPackageDtos.UpdateVideoPackageRequest;
import com.creatoros.packaging.VideoPackageDtos.VideoPackageResponse;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

/**
 * Coordinates project-scoped VideoPackage creation, concurrent duplicate protection,
 * explicit script linking, and version-checked updates.
 */
@Service
public class VideoPackageService {

    private final VideoPackagePersistenceHelper persistenceHelper;

    public VideoPackageService(VideoPackagePersistenceHelper persistenceHelper) {
        this.persistenceHelper = persistenceHelper;
    }

    public VideoPackageResponse getPackage(Long projectId) {
        return persistenceHelper.getPackage(projectId);
    }

    public VideoPackageResponse createPackage(Long projectId, CreateVideoPackageRequest request) {
        try {
            return persistenceHelper.insertInitialPackage(projectId, request);
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException(
                    "A video package already exists for this project.",
                    null,
                    null
            );
        }
    }

    public VideoPackageResponse updatePackage(Long projectId, UpdateVideoPackageRequest request) {
        return persistenceHelper.updatePackage(projectId, request);
    }
}
