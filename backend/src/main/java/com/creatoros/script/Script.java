package com.creatoros.script;

import com.creatoros.project.Project;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;

/**
 * Editable video script belonging to a persisted CreatorOS project.
 * Sections are stored independently for manual editing and future Milestone 3 AI updates.
 */
@Entity
@Table(
        name = "scripts",
        indexes = {
                @Index(name = "idx_scripts_project_updated", columnList = "project_id, updated_at")
        }
)
public class Script {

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
            foreignKey = @ForeignKey(name = "fk_scripts_project")
    )
    private Project project;

    @Column(nullable = false, length = 160)
    private String title;

    @Column(nullable = false, length = 10000)
    private String hook;

    @Column(nullable = false, length = 20000)
    private String introduction;

    @Column(nullable = false, length = 50000)
    private String mainContent;

    @Column(nullable = false, length = 20000)
    private String conclusion;

    @Column(nullable = false, length = 10000)
    private String callToAction;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;

    protected Script() {
    }

    public Script(
            Project project,
            String title,
            String hook,
            String introduction,
            String mainContent,
            String conclusion,
            String callToAction
    ) {
        this.project = project;
        this.title = title;
        this.hook = nonNullSection(hook);
        this.introduction = nonNullSection(introduction);
        this.mainContent = nonNullSection(mainContent);
        this.conclusion = nonNullSection(conclusion);
        this.callToAction = nonNullSection(callToAction);
    }

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
        this.hook = nonNullSection(this.hook);
        this.introduction = nonNullSection(this.introduction);
        this.mainContent = nonNullSection(this.mainContent);
        this.conclusion = nonNullSection(this.conclusion);
        this.callToAction = nonNullSection(this.callToAction);
    }

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
    }

    private String nonNullSection(String value) {
        return value != null ? value : "";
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

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getHook() {
        return hook;
    }

    public void setHook(String hook) {
        this.hook = nonNullSection(hook);
    }

    public String getIntroduction() {
        return introduction;
    }

    public void setIntroduction(String introduction) {
        this.introduction = nonNullSection(introduction);
    }

    public String getMainContent() {
        return mainContent;
    }

    public void setMainContent(String mainContent) {
        this.mainContent = nonNullSection(mainContent);
    }

    public String getConclusion() {
        return conclusion;
    }

    public void setConclusion(String conclusion) {
        this.conclusion = nonNullSection(conclusion);
    }

    public String getCallToAction() {
        return callToAction;
    }

    public void setCallToAction(String callToAction) {
        this.callToAction = nonNullSection(callToAction);
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
