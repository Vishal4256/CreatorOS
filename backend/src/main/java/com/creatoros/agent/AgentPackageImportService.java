package com.creatoros.agent;

import com.creatoros.agent.AgentArtifacts.HookOutput;
import com.creatoros.agent.AgentArtifacts.HookTaskMode;
import com.creatoros.agent.AgentArtifacts.HookVariation;
import com.creatoros.agent.AgentArtifacts.SeoOutput;
import com.creatoros.agent.AgentArtifacts.ThumbnailConcept;
import com.creatoros.agent.AgentArtifacts.ThumbnailOutput;
import com.creatoros.agent.AgentArtifacts.TitleOption;
import com.creatoros.agent.AgentArtifacts.TitleOutput;
import com.creatoros.agent.AgentRunDtos.SaveRunToPackageRequest;
import com.creatoros.ai.AiServiceException;
import com.creatoros.common.ConflictException;
import com.creatoros.common.ResourceNotFoundException;
import com.creatoros.packaging.VideoPackage;
import com.creatoros.packaging.VideoPackageDtos.CreateVideoPackageRequest;
import com.creatoros.packaging.VideoPackageDtos.UpdateVideoPackageRequest;
import com.creatoros.packaging.VideoPackageDtos.VideoPackageResponse;
import com.creatoros.packaging.VideoPackageRepository;
import com.creatoros.packaging.VideoPackageService;
import com.creatoros.project.ProjectRepository;
import java.util.List;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import tools.jackson.databind.ObjectMapper;

/**
 * Validates completed multi-agent run deliverables and explicitly imports user-selected
 * Hook, Title, SEO, and Thumbnail results into a project's persisted {@link VideoPackage}.
 */
@Service
public class AgentPackageImportService {

    private final ProjectRepository projectRepository;
    private final AgentRunRepository agentRunRepository;
    private final AgentStepRepository agentStepRepository;
    private final VideoPackageRepository videoPackageRepository;
    private final VideoPackageService videoPackageService;
    private final ObjectMapper objectMapper;

    public AgentPackageImportService(
            ProjectRepository projectRepository,
            AgentRunRepository agentRunRepository,
            AgentStepRepository agentStepRepository,
            VideoPackageRepository videoPackageRepository,
            VideoPackageService videoPackageService,
            ObjectMapper objectMapper
    ) {
        this.projectRepository = projectRepository;
        this.agentRunRepository = agentRunRepository;
        this.agentStepRepository = agentStepRepository;
        this.videoPackageRepository = videoPackageRepository;
        this.videoPackageService = videoPackageService;
        this.objectMapper = objectMapper;
    }

    public VideoPackageResponse saveSelectedDeliverables(
            Long projectId,
            Long runId,
            SaveRunToPackageRequest request
    ) {
        if (!projectRepository.existsById(projectId)) {
            throw new ResourceNotFoundException("Project not found with id: " + projectId);
        }

        AgentRun run = agentRunRepository.findByIdAndProjectId(runId, projectId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Agent run " + runId + " not found for project " + projectId
                ));

        if (run.getStatus() != AgentRunStatus.COMPLETED) {
            throw new AiServiceException(
                    HttpStatus.BAD_REQUEST,
                    "Agent Run Not Completed",
                    "Only completed agent runs can be imported into a video package."
            );
        }

        String selectedHook = extractHookSelection(runId, request);
        String selectedTitle = extractTitleSelection(runId, request);
        SeoOutput seo = extractSeoSelection(runId, request);
        ThumbnailConcept thumbnailConcept = extractThumbnailSelection(runId, request);

        String seoDescription = seo != null ? seo.description().trim() : null;
        List<String> seoKeywords = seo != null ? seo.keywords() : null;
        List<String> seoTags = seo != null ? seo.tags() : null;
        List<String> seoHashtags = seo != null ? seo.hashtags() : null;

        String thumbConceptName = thumbnailConcept != null ? thumbnailConcept.conceptName().trim() : null;
        String thumbOverlayText = thumbnailConcept != null ? thumbnailConcept.overlayText().trim() : null;
        String thumbVisualDirection = thumbnailConcept != null ? buildVisualDirection(thumbnailConcept) : null;
        String thumbImagePrompt = thumbnailConcept != null ? thumbnailConcept.imageGenerationPrompt().trim() : null;

        Optional<VideoPackage> existingPackage = videoPackageRepository.findByProjectId(projectId);
        if (existingPackage.isEmpty()) {
            if (request.expectedPackageVersion() != null) {
                throw new ConflictException(
                        "No video package exists for this project yet. Clear expectedPackageVersion before creating it.",
                        null,
                        null
                );
            }
            return videoPackageService.createPackage(
                    projectId,
                    new CreateVideoPackageRequest(
                            request.linkedScriptId(),
                            runId,
                            selectedTitle,
                            selectedHook,
                            seoDescription,
                            seoKeywords,
                            seoTags,
                            seoHashtags,
                            thumbConceptName,
                            thumbOverlayText,
                            thumbVisualDirection,
                            thumbImagePrompt
                    )
            );
        }

        VideoPackage currentPkg = existingPackage.get();
        if (request.expectedPackageVersion() == null) {
            throw new ConflictException(
                    "Package version is required when updating an existing video package.",
                    currentPkg.getVersion(),
                    currentPkg.getUpdatedAt()
            );
        }

        return videoPackageService.updatePackage(
                projectId,
                new UpdateVideoPackageRequest(
                        request.expectedPackageVersion(),
                        request.linkedScriptId(),
                        false,
                        runId,
                        selectedTitle,
                        selectedHook,
                        seoDescription,
                        seoKeywords,
                        seoTags,
                        seoHashtags,
                        thumbConceptName,
                        thumbOverlayText,
                        thumbVisualDirection,
                        thumbImagePrompt
                )
        );
    }

    private String extractHookSelection(Long runId, SaveRunToPackageRequest request) {
        boolean wantImproved = Boolean.TRUE.equals(request.useImprovedHook());
        Integer variationIdx = request.hookVariationIndex();
        if (!wantImproved && variationIdx == null) {
            return null;
        }

        HookOutput hookOutput = loadCompletedStepArtifact(runId, AgentRole.HOOK, HookOutput.class);
        try {
            hookOutput.validate(
                    wantImproved ? HookTaskMode.IMPROVE : HookTaskMode.GENERATE,
                    wantImproved
            );
        } catch (AgentOutputValidationException ex) {
            throw new AiServiceException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid Hook Selection",
                    ex.getMessage(),
                    ex
            );
        }

        if (wantImproved) {
            if (hookOutput.existingHookImproved() == null || hookOutput.existingHookImproved().isBlank()) {
                throw new AiServiceException(
                        HttpStatus.BAD_REQUEST,
                        "Improved Hook Unavailable",
                        "This Hook Agent run did not produce an improved version of an existing hook."
                );
            }
            return hookOutput.existingHookImproved().trim();
        }

        if (variationIdx < 0 || variationIdx >= hookOutput.variations().size()) {
            throw new AiServiceException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid Hook Selection",
                    "Selected hook variation index (" + variationIdx + ") does not exist in this run."
            );
        }

        HookVariation variation = hookOutput.variations().get(variationIdx);
        return variation.hookText().trim();
    }

    private String extractTitleSelection(Long runId, SaveRunToPackageRequest request) {
        Integer titleIdx = request.titleOptionIndex();
        if (titleIdx == null) {
            return null;
        }

        TitleOutput titleOutput = loadCompletedStepArtifact(runId, AgentRole.TITLE, TitleOutput.class);
        try {
            titleOutput.validate();
        } catch (AgentOutputValidationException ex) {
            throw new AiServiceException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid Title Artifact",
                    ex.getMessage(),
                    ex
            );
        }

        if (titleIdx < 0 || titleIdx >= titleOutput.options().size()) {
            throw new AiServiceException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid Title Selection",
                    "Selected title option index (" + titleIdx + ") does not exist in this run."
            );
        }

        TitleOption option = titleOutput.options().get(titleIdx);
        return option.title().trim();
    }

    private SeoOutput extractSeoSelection(Long runId, SaveRunToPackageRequest request) {
        if (!Boolean.TRUE.equals(request.importSeo())) {
            return null;
        }

        SeoOutput seoOutput = loadCompletedStepArtifact(runId, AgentRole.SEO, SeoOutput.class);
        try {
            seoOutput.validate();
        } catch (AgentOutputValidationException ex) {
            throw new AiServiceException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid SEO Artifact",
                    ex.getMessage(),
                    ex
            );
        }
        return seoOutput;
    }

    private ThumbnailConcept extractThumbnailSelection(Long runId, SaveRunToPackageRequest request) {
        Integer thumbIdx = request.thumbnailConceptIndex();
        if (thumbIdx == null) {
            return null;
        }

        ThumbnailOutput thumbOutput = loadCompletedStepArtifact(runId, AgentRole.THUMBNAIL, ThumbnailOutput.class);
        try {
            thumbOutput.validate();
        } catch (AgentOutputValidationException ex) {
            throw new AiServiceException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid Thumbnail Artifact",
                    ex.getMessage(),
                    ex
            );
        }

        if (thumbIdx < 0 || thumbIdx >= thumbOutput.concepts().size()) {
            throw new AiServiceException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid Thumbnail Selection",
                    "Selected thumbnail concept index (" + thumbIdx + ") does not exist in this run."
            );
        }

        return thumbOutput.concepts().get(thumbIdx);
    }

    private <T> T loadCompletedStepArtifact(Long runId, AgentRole role, Class<T> artifactType) {
        AgentStep step = agentStepRepository
                .findFirstByAgentRunIdAndAgentRoleOrderByStepOrderDescIdDesc(runId, role)
                .filter(candidate -> candidate.getStatus() == AgentStepStatus.COMPLETED)
                .orElseThrow(() -> new AiServiceException(
                        HttpStatus.BAD_REQUEST,
                        "Deliverable Not Available",
                        "No completed " + role.getDisplayName() + " deliverable was found for this run."
                ));

        try {
            return objectMapper.readValue(step.getOutputJson(), artifactType);
        } catch (Exception ex) {
            throw new AiServiceException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid Agent Artifact",
                    "The persisted output from " + role.getDisplayName() + " could not be parsed cleanly.",
                    ex
            );
        }
    }

    private String buildVisualDirection(ThumbnailConcept concept) {
        String combined = concept.visualComposition().trim()
                + "\n\nColor & Typography: "
                + concept.colorAndTypographyDirection().trim();
        return AgentPromptSanitizer.truncate(combined, 4000);
    }
}
