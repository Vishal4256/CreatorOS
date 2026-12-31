package com.creatoros.packaging;

import com.creatoros.packaging.VideoPackageDtos.CreateVideoPackageRequest;
import com.creatoros.packaging.VideoPackageDtos.UpdateVideoPackageRequest;
import com.creatoros.packaging.VideoPackageDtos.VideoPackageResponse;
import jakarta.validation.Valid;
import java.net.URI;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/api/projects/{projectId}/package")
public class VideoPackageController {

    private final VideoPackageService videoPackageService;

    public VideoPackageController(VideoPackageService videoPackageService) {
        this.videoPackageService = videoPackageService;
    }

    @GetMapping
    public VideoPackageResponse getPackage(@PathVariable Long projectId) {
        return videoPackageService.getPackage(projectId);
    }

    @PostMapping
    public ResponseEntity<VideoPackageResponse> createPackage(
            @PathVariable Long projectId,
            @Valid @RequestBody(required = false) CreateVideoPackageRequest request
    ) {
        VideoPackageResponse created = videoPackageService.createPackage(projectId, request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest().build().toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PatchMapping
    public VideoPackageResponse updatePackage(
            @PathVariable Long projectId,
            @Valid @RequestBody UpdateVideoPackageRequest request
    ) {
        return videoPackageService.updatePackage(projectId, request);
    }
}
