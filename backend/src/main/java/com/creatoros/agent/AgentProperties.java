package com.creatoros.agent;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Externalized runtime limits for Milestone 4 multi-agent orchestration.
 */
@ConfigurationProperties(prefix = "creatoros.agent")
public class AgentProperties {

    private int maxStepsPerRun = 10;
    private int stepMaxOutputTokens = 4000;
    private int executorCorePoolSize = 4;
    private int executorMaxPoolSize = 8;
    private int executorQueueCapacity = 32;

    public int getMaxStepsPerRun() {
        return maxStepsPerRun;
    }

    public void setMaxStepsPerRun(int maxStepsPerRun) {
        this.maxStepsPerRun = maxStepsPerRun;
    }

    public int getStepMaxOutputTokens() {
        return stepMaxOutputTokens;
    }

    public void setStepMaxOutputTokens(int stepMaxOutputTokens) {
        this.stepMaxOutputTokens = stepMaxOutputTokens;
    }

    public int getExecutorCorePoolSize() {
        return executorCorePoolSize;
    }

    public void setExecutorCorePoolSize(int executorCorePoolSize) {
        this.executorCorePoolSize = executorCorePoolSize;
    }

    public int getExecutorMaxPoolSize() {
        return executorMaxPoolSize;
    }

    public void setExecutorMaxPoolSize(int executorMaxPoolSize) {
        this.executorMaxPoolSize = executorMaxPoolSize;
    }

    public int getExecutorQueueCapacity() {
        return executorQueueCapacity;
    }

    public void setExecutorQueueCapacity(int executorQueueCapacity) {
        this.executorQueueCapacity = executorQueueCapacity;
    }
}
