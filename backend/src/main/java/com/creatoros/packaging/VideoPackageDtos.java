package com.creatoros.packaging;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

/**
 * Request and response DTOs for project-scoped editable VideoPackage endpoints.
 */
public final class VideoPackageDtos {

    private VideoPackageDtos() {
    }

    public record CreateVideoPackageRequest(
            Long linkedScriptId,

            Long sourceRunId,

            @Size(max = 160, message = "Selected title must be 160 characters or fewer.")
            String selectedTitle,

            @Size(max = 10000, message = "Selected hook must be 10,000 characters or fewer.")
            String selectedHook,

            @Size(max = 5000, message = "SEO description must be 5,000 characters or fewer.")
            String seoDescription,

            @Size(max = 20, message = "SEO keywords cannot exceed 20 entries.")
            List<
                    @NotBlank(message = "SEO keyword cannot be blank.")
                    @Size(max = 60, message = "Each SEO keyword must be 60 characters or fewer.")
                    String> seoKeywords,

            @Size(max = 30, message = "SEO tags cannot exceed 30 entries.")
            List<
                    @NotBlank(message = "SEO tag cannot be blank.")
                    @Size(max = 60, message = "Each SEO tag must be 60 characters or fewer.")
                    String> seoTags,

            @Size(max = 10, message = "Hashtags cannot exceed 10 entries.")
            List<
                    @NotBlank(message = "Hashtag cannot be blank.")
                    @Size(max = 40, message = "Each hashtag must be 40 characters or fewer.")
                    @Pattern(regexp = "^#[\\p{L}\\p{N}_-]+$", message = "Hashtags must start with # and contain no spaces.")
                    String> seoHashtags,

            @Size(max = 160, message = "Thumbnail concept name must be 160 characters or fewer.")
            String thumbnailConceptName,

            @Size(max = 80, message = "Thumbnail overlay text must be 80 characters or fewer.")
            String thumbnailOverlayText,

            @Size(max = 4000, message = "Thumbnail visual direction must be 4,000 characters or fewer.")
            String thumbnailVisualDirection,

            @Size(max = 4000, message = "Thumbnail image prompt must be 4,000 characters or fewer.")
            String thumbnailImagePrompt
    ) {
    }

    public record UpdateVideoPackageRequest(
            @NotNull(message = "Package version is required to save changes.")
            Long version,

            Long linkedScriptId,

            Boolean clearLinkedScript,

            Long sourceRunId,

            @Size(max = 160, message = "Selected title must be 160 characters or fewer.")
            String selectedTitle,

            @Size(max = 10000, message = "Selected hook must be 10,000 characters or fewer.")
            String selectedHook,

            @Size(max = 5000, message = "SEO description must be 5,000 characters or fewer.")
            String seoDescription,

            @Size(max = 20, message = "SEO keywords cannot exceed 20 entries.")
            List<
                    @NotBlank(message = "SEO keyword cannot be blank.")
                    @Size(max = 60, message = "Each SEO keyword must be 60 characters or fewer.")
                    String> seoKeywords,

            @Size(max = 30, message = "SEO tags cannot exceed 30 entries.")
            List<
                    @NotBlank(message = "SEO tag cannot be blank.")
                    @Size(max = 60, message = "Each SEO tag must be 60 characters or fewer.")
                    String> seoTags,

            @Size(max = 10, message = "Hashtags cannot exceed 10 entries.")
            List<
                    @NotBlank(message = "Hashtag cannot be blank.")
                    @Size(max = 40, message = "Each hashtag must be 40 characters or fewer.")
                    @Pattern(regexp = "^#[\\p{L}\\p{N}_-]+$", message = "Hashtags must start with # and contain no spaces.")
                    String> seoHashtags,

            @Size(max = 160, message = "Thumbnail concept name must be 160 characters or fewer.")
            String thumbnailConceptName,

            @Size(max = 80, message = "Thumbnail overlay text must be 80 characters or fewer.")
            String thumbnailOverlayText,

            @Size(max = 4000, message = "Thumbnail visual direction must be 4,000 characters or fewer.")
            String thumbnailVisualDirection,

            @Size(max = 4000, message = "Thumbnail image prompt must be 4,000 characters or fewer.")
            String thumbnailImagePrompt
    ) {
        @AssertTrue(message = "Specify either linkedScriptId or clearLinkedScript, not both.")
        public boolean isScriptLinkUpdateValid() {
            return !(linkedScriptId != null && Boolean.TRUE.equals(clearLinkedScript));
        }
    }

    public record VideoPackageResponse(
            boolean exists,
            Long id,
            Long version,
            Long projectId,
            String projectTitle,
            Long linkedScriptId,
            String linkedScriptTitle,
            Long sourceRunId,
            String selectedTitle,
            String selectedHook,
            String seoDescription,
            List<String> seoKeywords,
            List<String> seoTags,
            List<String> seoHashtags,
            String thumbnailConceptName,
            String thumbnailOverlayText,
            String thumbnailVisualDirection,
            String thumbnailImagePrompt,
            Instant createdAt,
            Instant updatedAt
    ) {
        public static VideoPackageResponse empty(Long projectId, String projectTitle) {
            return new VideoPackageResponse(
                    false,
                    null,
                    null,
                    projectId,
                    projectTitle,
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                    List.of(),
                    List.of(),
                    List.of(),
                    null,
                    null,
                    null,
                    null,
                    null,
                    null
            );
        }
    }
}
