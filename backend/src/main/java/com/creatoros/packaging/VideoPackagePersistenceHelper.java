package com.creatoros.packaging;

import com.creatoros.agent.AgentRunRepository;
import com.creatoros.common.ConflictException;
import com.creatoros.common.ResourceNotFoundException;
import com.creatoros.packaging.VideoPackageDtos.CreateVideoPackageRequest;
import com.creatoros.packaging.VideoPackageDtos.UpdateVideoPackageRequest;
import com.creatoros.packaging.VideoPackageDtos.VideoPackageResponse;
import com.creatoros.project.Project;
import com.creatoros.project.ProjectRepository;
import com.creatoros.script.Script;
import com.creatoros.script.ScriptRepository;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Objects;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

/**
 * Transactional persistence operations for {@link VideoPackage} lifecycle and optimistic locking.
 */
@Component
public class VideoPackagePersistenceHelper {

    private static final TypeReference<List<String>> STRING_LIST_TYPE = new TypeReference<>() {
    };

    private final VideoPackageRepository videoPackageRepository;
    private final ProjectRepository projectRepository;
    private final ScriptRepository scriptRepository;
    private final AgentRunRepository agentRunRepository;
    private final ObjectMapper objectMapper;

    public VideoPackagePersistenceHelper(
            VideoPackageRepository videoPackageRepository,
            ProjectRepository projectRepository,
            ScriptRepository scriptRepository,
            AgentRunRepository agentRunRepository,
            ObjectMapper objectMapper
    ) {
        this.videoPackageRepository = videoPackageRepository;
        this.projectRepository = projectRepository;
        this.scriptRepository = scriptRepository;
        this.agentRunRepository = agentRunRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public VideoPackageResponse getPackage(Long projectId) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found with id: " + projectId));

        return videoPackageRepository.findByProjectId(projectId)
                .map(pkg -> toResponse(pkg, project.getTitle()))
                .orElseGet(() -> VideoPackageResponse.empty(project.getId(), project.getTitle()));
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public VideoPackageResponse insertInitialPackage(Long projectId, CreateVideoPackageRequest request) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found with id: " + projectId));

        if (videoPackageRepository.existsByProjectId(projectId)) {
            throw new ConflictException(
                    "A video package already exists for this project.",
                    null,
                    null
            );
        }

        VideoPackage pkg = new VideoPackage(project);

        if (request != null) {
            if (request.linkedScriptId() != null) {
                validateOwnedScript(projectId, request.linkedScriptId());
                pkg.setLinkedScriptId(request.linkedScriptId());
            }
            if (request.sourceRunId() != null) {
                validateOwnedRun(projectId, request.sourceRunId());
                pkg.setSourceRunId(request.sourceRunId());
            }
            pkg.setSelectedTitle(normalizeOptionalText(request.selectedTitle()));
            pkg.setSelectedHook(normalizeOptionalText(request.selectedHook()));
            pkg.setSeoDescription(normalizeOptionalText(request.seoDescription()));
            if (request.seoKeywords() != null) {
                pkg.setSeoKeywordsJson(serializeList(request.seoKeywords()));
            }
            if (request.seoTags() != null) {
                pkg.setSeoTagsJson(serializeList(request.seoTags()));
            }
            if (request.seoHashtags() != null) {
                pkg.setSeoHashtagsJson(serializeList(request.seoHashtags()));
            }
            pkg.setThumbnailConceptName(normalizeOptionalText(request.thumbnailConceptName()));
            pkg.setThumbnailOverlayText(normalizeOptionalText(request.thumbnailOverlayText()));
            pkg.setThumbnailVisualDirection(normalizeOptionalText(request.thumbnailVisualDirection()));
            pkg.setThumbnailImagePrompt(normalizeOptionalText(request.thumbnailImagePrompt()));
        }

        VideoPackage saved = videoPackageRepository.saveAndFlush(pkg);
        return toResponse(saved, project.getTitle());
    }

    @Transactional
    public VideoPackageResponse updatePackage(Long projectId, UpdateVideoPackageRequest request) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found with id: " + projectId));

        VideoPackage pkg = videoPackageRepository.findByProjectId(projectId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Video package not found for project " + projectId
                ));

        if (!Objects.equals(pkg.getVersion(), request.version())) {
            throw new ConflictException(
                    "This video package has newer saved changes on the server. Reload before saving.",
                    pkg.getVersion(),
                    pkg.getUpdatedAt()
            );
        }

        boolean changed = false;

        if (Boolean.TRUE.equals(request.clearLinkedScript())) {
            if (pkg.getLinkedScriptId() != null) {
                pkg.setLinkedScriptId(null);
                changed = true;
            }
        } else if (request.linkedScriptId() != null) {
            validateOwnedScript(projectId, request.linkedScriptId());
            if (!Objects.equals(pkg.getLinkedScriptId(), request.linkedScriptId())) {
                pkg.setLinkedScriptId(request.linkedScriptId());
                changed = true;
            }
        }

        if (request.sourceRunId() != null) {
            validateOwnedRun(projectId, request.sourceRunId());
            if (!Objects.equals(pkg.getSourceRunId(), request.sourceRunId())) {
                pkg.setSourceRunId(request.sourceRunId());
                changed = true;
            }
        }

        if (request.selectedTitle() != null) {
            String next = normalizeOptionalText(request.selectedTitle());
            if (!Objects.equals(pkg.getSelectedTitle(), next)) {
                pkg.setSelectedTitle(next);
                changed = true;
            }
        }

        if (request.selectedHook() != null) {
            String next = normalizeOptionalText(request.selectedHook());
            if (!Objects.equals(pkg.getSelectedHook(), next)) {
                pkg.setSelectedHook(next);
                changed = true;
            }
        }

        if (request.seoDescription() != null) {
            String next = normalizeOptionalText(request.seoDescription());
            if (!Objects.equals(pkg.getSeoDescription(), next)) {
                pkg.setSeoDescription(next);
                changed = true;
            }
        }

        if (request.seoKeywords() != null) {
            String next = serializeList(request.seoKeywords());
            if (!Objects.equals(pkg.getSeoKeywordsJson(), next)) {
                pkg.setSeoKeywordsJson(next);
                changed = true;
            }
        }

        if (request.seoTags() != null) {
            String next = serializeList(request.seoTags());
            if (!Objects.equals(pkg.getSeoTagsJson(), next)) {
                pkg.setSeoTagsJson(next);
                changed = true;
            }
        }

        if (request.seoHashtags() != null) {
            String next = serializeList(request.seoHashtags());
            if (!Objects.equals(pkg.getSeoHashtagsJson(), next)) {
                pkg.setSeoHashtagsJson(next);
                changed = true;
            }
        }

        if (request.thumbnailConceptName() != null) {
            String next = normalizeOptionalText(request.thumbnailConceptName());
            if (!Objects.equals(pkg.getThumbnailConceptName(), next)) {
                pkg.setThumbnailConceptName(next);
                changed = true;
            }
        }

        if (request.thumbnailOverlayText() != null) {
            String next = normalizeOptionalText(request.thumbnailOverlayText());
            if (!Objects.equals(pkg.getThumbnailOverlayText(), next)) {
                pkg.setThumbnailOverlayText(next);
                changed = true;
            }
        }

        if (request.thumbnailVisualDirection() != null) {
            String next = normalizeOptionalText(request.thumbnailVisualDirection());
            if (!Objects.equals(pkg.getThumbnailVisualDirection(), next)) {
                pkg.setThumbnailVisualDirection(next);
                changed = true;
            }
        }

        if (request.thumbnailImagePrompt() != null) {
            String next = normalizeOptionalText(request.thumbnailImagePrompt());
            if (!Objects.equals(pkg.getThumbnailImagePrompt(), next)) {
                pkg.setThumbnailImagePrompt(next);
                changed = true;
            }
        }

        if (!changed) {
            return toResponse(pkg, project.getTitle());
        }

        VideoPackage saved = videoPackageRepository.saveAndFlush(pkg);
        return toResponse(saved, project.getTitle());
    }

    private void validateOwnedScript(Long projectId, Long scriptId) {
        if (scriptRepository.findByIdAndProjectId(scriptId, projectId).isEmpty()) {
            throw new ResourceNotFoundException(
                    "Script " + scriptId + " not found for project " + projectId
            );
        }
    }

    private void validateOwnedRun(Long projectId, Long runId) {
        if (agentRunRepository.findByIdAndProjectId(runId, projectId).isEmpty()) {
            throw new ResourceNotFoundException(
                    "Agent run " + runId + " not found for project " + projectId
            );
        }
    }

    private VideoPackageResponse toResponse(VideoPackage pkg, String projectTitle) {
        String linkedScriptTitle = null;
        if (pkg.getLinkedScriptId() != null) {
            linkedScriptTitle = scriptRepository
                    .findByIdAndProjectId(pkg.getLinkedScriptId(), pkg.getProject().getId())
                    .map(Script::getTitle)
                    .orElse(null);
        }

        return new VideoPackageResponse(
                true,
                pkg.getId(),
                pkg.getVersion(),
                pkg.getProject().getId(),
                projectTitle,
                pkg.getLinkedScriptId(),
                linkedScriptTitle,
                pkg.getSourceRunId(),
                pkg.getSelectedTitle(),
                pkg.getSelectedHook(),
                pkg.getSeoDescription(),
                deserializeList(pkg.getSeoKeywordsJson()),
                deserializeList(pkg.getSeoTagsJson()),
                deserializeList(pkg.getSeoHashtagsJson()),
                pkg.getThumbnailConceptName(),
                pkg.getThumbnailOverlayText(),
                pkg.getThumbnailVisualDirection(),
                pkg.getThumbnailImagePrompt(),
                pkg.getCreatedAt(),
                pkg.getUpdatedAt()
        );
    }

    private String normalizeOptionalText(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String serializeList(List<String> items) {
        LinkedHashSet<String> normalized = new LinkedHashSet<>();
        for (String item : items) {
            if (item != null && !item.isBlank()) {
                normalized.add(item.trim());
            }
        }
        try {
            return objectMapper.writeValueAsString(List.copyOf(normalized));
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to serialize list metadata.", ex);
        }
    }

    private List<String> deserializeList(String json) {
        if (json == null || json.isBlank()) {
            return List.of();
        }
        try {
            List<String> parsed = objectMapper.readValue(json, STRING_LIST_TYPE);
            return parsed != null ? List.copyOf(parsed) : List.of();
        } catch (Exception ex) {
            return List.of();
        }
    }
}
