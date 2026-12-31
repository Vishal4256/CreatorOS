package com.creatoros.agent;

/**
 * Persisted lifecycle status of an orchestrated multi-agent run.
 */
public enum AgentRunStatus {
    PENDING,
    RUNNING,
    COMPLETED,
    FAILED,
    CANCELLED;

    public boolean isActive() {
        return this == PENDING || this == RUNNING;
    }

    public boolean isTerminal() {
        return !isActive();
    }
}
