package com.creatoros.agent;

import com.creatoros.project.Project;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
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
 * Persisted multi-agent orchestration execution bound to a local workspace Project.
 */
@Entity
@Table(
        name = "agent_runs",
        indexes = {
                @Index(name = "idx_agent_runs_project_created", columnList = "project_id, created_at"),
                @Index(name = "idx_agent_runs_project_mode_status", columnList = "project_id, workflow_mode, status"),
                @Index(name = "idx_agent_runs_status", columnList = "status")
        }
)
public class AgentRun {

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
            foreignKey = @ForeignKey(name = "fk_agent_runs_project")
    )
    private Project project;

    @Enumerated(EnumType.STRING)
    @Column(name = "workflow_mode", nullable = false, length = 32)
    private AgentWorkflowMode workflowMode;

    @Column(nullable = false, length = 2000)
    private String goal;

    private Long targetScriptId;

    private Long appliedScriptId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private AgentRunStatus status;

    @Column(nullable = false)
    private boolean cancelRequested;

    @Column(length = 20000)
    private String managerPlanJson;

    @Column(length = 10000)
    private String finalSummary;

    @Column(length = 32)
    private String provider;

    @Column(length = 64)
    private String model;

    @Column(length = 1000)
    private String errorMessage;

    @Column(length = 2000)
    private String optionsJson;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;

    private Instant startedAt;

    private Instant completedAt;

    protected AgentRun() {
    }

    public AgentRun(
            Project project,
            AgentWorkflowMode workflowMode,
            String goal,
            Long targetScriptId,
            String provider,
            String model
    ) {
        this.project = project;
        this.workflowMode = workflowMode;
        this.goal = goal;
        this.targetScriptId = targetScriptId;
        this.status = AgentRunStatus.PENDING;
        this.cancelRequested = false;
        this.provider = provider;
        this.model = model;
    }

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
        if (this.status == null) {
            this.status = AgentRunStatus.PENDING;
        }
    }

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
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

    public AgentWorkflowMode getWorkflowMode() {
        return workflowMode;
    }

    public String getGoal() {
        return goal;
    }

    public Long getTargetScriptId() {
        return targetScriptId;
    }

    public Long getAppliedScriptId() {
        return appliedScriptId;
    }

    public void setAppliedScriptId(Long appliedScriptId) {
        this.appliedScriptId = appliedScriptId;
    }

    public AgentRunStatus getStatus() {
        return status;
    }

    public void setStatus(AgentRunStatus status) {
        this.status = status;
    }

    public boolean isCancelRequested() {
        return cancelRequested;
    }

    public void setCancelRequested(boolean cancelRequested) {
        this.cancelRequested = cancelRequested;
    }

    public String getManagerPlanJson() {
        return managerPlanJson;
    }

    public void setManagerPlanJson(String managerPlanJson) {
        this.managerPlanJson = managerPlanJson;
    }

    public String getFinalSummary() {
        return finalSummary;
    }

    public void setFinalSummary(String finalSummary) {
        this.finalSummary = finalSummary;
    }

    public String getProvider() {
        return provider;
    }

    public void setProvider(String provider) {
        this.provider = provider;
    }

    public String getModel() {
        return model;
    }

    public void setModel(String model) {
        this.model = model;
    }

    public String getErrorMessage() {
        return errorMessage;
    }

    public void setErrorMessage(String errorMessage) {
        this.errorMessage = errorMessage;
    }

    public String getOptionsJson() {
        return optionsJson;
    }

    public void setOptionsJson(String optionsJson) {
        this.optionsJson = optionsJson;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public Instant getStartedAt() {
        return startedAt;
    }

    public void setStartedAt(Instant startedAt) {
        this.startedAt = startedAt;
    }

    public Instant getCompletedAt() {
        return completedAt;
    }

    public void setCompletedAt(Instant completedAt) {
        this.completedAt = completedAt;
    }
}
