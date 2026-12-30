package com.creatoros.project;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;

/**
 * Request and response DTOs for project endpoints.
 */
public final class ProjectDtos {

    private ProjectDtos() {
    }

    public record CreateProjectRequest(
            @NotBlank(message = "Project title is required.")
            @Size(max = 160, message = "Project title must be 160 characters or fewer.")
            String title,

            @NotBlank(message = "Category is required.")
            @Size(max = 80, message = "Category must be 80 characters or fewer.")
            String category,

            @Size(max = 80, message = "Format must be 80 characters or fewer.")
            String format,

            @Size(max = 2000, message = "Notes must be 2000 characters or fewer.")
            String notes,

            ProjectStatus status
    ) {
    }

    public record UpdateProjectRequest(
            @Pattern(regexp = ".*\\S.*", message = "Project title cannot be blank.")
            @Size(max = 160, message = "Project title must be 160 characters or fewer.")
            String title,

            @Pattern(regexp = ".*\\S.*", message = "Category cannot be blank.")
            @Size(max = 80, message = "Category must be 80 characters or fewer.")
            String category,

            @Size(max = 80, message = "Format must be 80 characters or fewer.")
            String format,

            @Size(max = 2000, message = "Notes must be 2000 characters or fewer.")
            String notes,

            ProjectStatus status
    ) {
    }

    public record ProjectResponse(
            Long id,
            String title,
            String category,
            String format,
            String notes,
            ProjectStatus status,
            Instant createdAt,
            Instant updatedAt,
            Instant publishedAt
    ) {
        public static ProjectResponse from(Project project) {
            return new ProjectResponse(
                    project.getId(),
                    project.getTitle(),
                    project.getCategory(),
                    project.getFormat(),
                    project.getNotes(),
                    project.getStatus(),
                    project.getCreatedAt(),
                    project.getUpdatedAt(),
                    project.getPublishedAt()
            );
        }
    }
}
