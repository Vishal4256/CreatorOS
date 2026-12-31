package com.creatoros.agent;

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
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;

/**
 * Persisted step execution record and structured artifact output within an {@link AgentRun}.
 */
@Entity
@Table(
        name = "agent_steps",
        indexes = {
                @Index(name = "idx_agent_steps_run_order", columnList = "agent_run_id, step_order")
        }
)
public class AgentStep {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Version
    @Column(nullable = false)
    private Long version;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "agent_run_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_agent_steps_run")
    )
    private AgentRun agentRun;

    @Column(name = "step_order", nullable = false)
    private int stepOrder;

    @Enumerated(EnumType.STRING)
    @Column(name = "agent_role", nullable = false, length = 24)
    private AgentRole agentRole;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private AgentStepStatus status;

    @Column(length = 4000)
    private String inputSummary;

    @Column(length = 100000)
    private String outputJson;

    @Column(length = 4000)
    private String outputPreview;

    @Column(length = 64)
    private String model;

    private Long durationMs;

    @Column(length = 1000)
    private String errorMessage;

    private Instant startedAt;

    private Instant completedAt;

    protected AgentStep() {
    }

    public AgentStep(
            AgentRun agentRun,
            int stepOrder,
            AgentRole agentRole,
            AgentStepStatus status,
            String inputSummary
    ) {
        this.agentRun = agentRun;
        this.stepOrder = stepOrder;
        this.agentRole = agentRole;
        this.status = status != null ? status : AgentStepStatus.PENDING;
        this.inputSummary = inputSummary;
    }

    public Long getId() {
        return id;
    }

    public Long getVersion() {
        return version;
    }

    public AgentRun getAgentRun() {
        return agentRun;
    }

    public int getStepOrder() {
        return stepOrder;
    }

    public AgentRole getAgentRole() {
        return agentRole;
    }

    public AgentStepStatus getStatus() {
        return status;
    }

    public void setStatus(AgentStepStatus status) {
        this.status = status;
    }

    public String getInputSummary() {
        return inputSummary;
    }

    public void setInputSummary(String inputSummary) {
        this.inputSummary = inputSummary;
    }

    public String getOutputJson() {
        return outputJson;
    }

    public void setOutputJson(String outputJson) {
        this.outputJson = outputJson;
    }

    public String getOutputPreview() {
        return outputPreview;
    }

    public void setOutputPreview(String outputPreview) {
        this.outputPreview = outputPreview;
    }

    public String getModel() {
        return model;
    }

    public void setModel(String model) {
        this.model = model;
    }

    public Long getDurationMs() {
        return durationMs;
    }

    public void setDurationMs(Long durationMs) {
        this.durationMs = durationMs;
    }

    public String getErrorMessage() {
        return errorMessage;
    }

    public void setErrorMessage(String errorMessage) {
        this.errorMessage = errorMessage;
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
