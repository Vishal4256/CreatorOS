package com.creatoros.agent;

/**
 * Persisted lifecycle status of an individual specialist step inside an {@link AgentRun}.
 */
public enum AgentStepStatus {
    PENDING,
    RUNNING,
    COMPLETED,
    FAILED,
    SKIPPED,
    CANCELLED
}
