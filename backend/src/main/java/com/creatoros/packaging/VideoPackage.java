package com.creatoros.packaging;

import com.creatoros.project.Project;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.persistence.Version;
import java.time.Instant;

/**
 * Editable packaging brief associated with a single CreatorOS project (one package per project
 * for Milestone 4B), optionally linked to an approved Studio {@code Script} inside the same project.
 */
@Entity
@Table(
        name = "video_packages",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_video_packages_project", columnNames = "project_id")
        }
)
public class VideoPackage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Version
    @Column(nullable = false)
    private Long version;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "project_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_video_packages_project")
    )
    private Project project;

    private Long linkedScriptId;

    private Long sourceRunId;

    @Column(length = 160)
    private String selectedTitle;

    @Column(length = 10000)
    private String selectedHook;

    @Column(length = 5000)
    private String seoDescription;

    @Column(nullable = false, length = 4000)
    private String seoKeywordsJson = "[]";

    @Column(nullable = false, length = 4000)
    private String seoTagsJson = "[]";

    @Column(nullable = false, length = 2000)
    private String seoHashtagsJson = "[]";

    @Column(length = 160)
    private String thumbnailConceptName;

    @Column(length = 80)
    private String thumbnailOverlayText;

    @Column(length = 4000)
    private String thumbnailVisualDirection;

    @Column(length = 4000)
    private String thumbnailImagePrompt;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;

    protected VideoPackage() {
    }

    public VideoPackage(Project project) {
        this.project = project;
    }

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
        this.seoKeywordsJson = nonBlankJsonArray(this.seoKeywordsJson);
        this.seoTagsJson = nonBlankJsonArray(this.seoTagsJson);
        this.seoHashtagsJson = nonBlankJsonArray(this.seoHashtagsJson);
    }

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
        this.seoKeywordsJson = nonBlankJsonArray(this.seoKeywordsJson);
        this.seoTagsJson = nonBlankJsonArray(this.seoTagsJson);
        this.seoHashtagsJson = nonBlankJsonArray(this.seoHashtagsJson);
    }

    private String nonBlankJsonArray(String raw) {
        return (raw == null || raw.isBlank()) ? "[]" : raw;
    }

    public Long getId() {
        return id;
    }

    public Long getVersion() {
        return version;
    }

    public Project getProject() {
        return project;
    }

    public Long getLinkedScriptId() {
        return linkedScriptId;
    }

    public void setLinkedScriptId(Long linkedScriptId) {
        this.linkedScriptId = linkedScriptId;
    }

    public Long getSourceRunId() {
        return sourceRunId;
    }

    public void setSourceRunId(Long sourceRunId) {
        this.sourceRunId = sourceRunId;
    }

    public String getSelectedTitle() {
        return selectedTitle;
    }

    public void setSelectedTitle(String selectedTitle) {
        this.selectedTitle = selectedTitle;
    }

    public String getSelectedHook() {
        return selectedHook;
    }

    public void setSelectedHook(String selectedHook) {
        this.selectedHook = selectedHook;
    }

    public String getSeoDescription() {
        return seoDescription;
    }

    public void setSeoDescription(String seoDescription) {
        this.seoDescription = seoDescription;
    }

    public String getSeoKeywordsJson() {
        return seoKeywordsJson;
    }

    public void setSeoKeywordsJson(String seoKeywordsJson) {
        this.seoKeywordsJson = nonBlankJsonArray(seoKeywordsJson);
    }

    public String getSeoTagsJson() {
        return seoTagsJson;
    }

    public void setSeoTagsJson(String seoTagsJson) {
        this.seoTagsJson = nonBlankJsonArray(seoTagsJson);
    }

    public String getSeoHashtagsJson() {
        return seoHashtagsJson;
    }

    public void setSeoHashtagsJson(String seoHashtagsJson) {
        this.seoHashtagsJson = nonBlankJsonArray(seoHashtagsJson);
    }

    public String getThumbnailConceptName() {
        return thumbnailConceptName;
    }

    public void setThumbnailConceptName(String thumbnailConceptName) {
        this.thumbnailConceptName = thumbnailConceptName;
    }

    public String getThumbnailOverlayText() {
        return thumbnailOverlayText;
    }

    public void setThumbnailOverlayText(String thumbnailOverlayText) {
        this.thumbnailOverlayText = thumbnailOverlayText;
    }

    public String getThumbnailVisualDirection() {
        return thumbnailVisualDirection;
    }

    public void setThumbnailVisualDirection(String thumbnailVisualDirection) {
        this.thumbnailVisualDirection = thumbnailVisualDirection;
    }

    public String getThumbnailImagePrompt() {
        return thumbnailImagePrompt;
    }

    public void setThumbnailImagePrompt(String thumbnailImagePrompt) {
        this.thumbnailImagePrompt = thumbnailImagePrompt;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
