package com.creatoros.agent;

import java.util.concurrent.ThreadPoolExecutor;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.task.TaskExecutor;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

/**
 * Configures a bounded virtual-thread-backed TaskExecutor for background agent runs
 * so task submission rejections fail cleanly without starving database connections.
 */
@Configuration
public class AgentExecutorConfig {

    @Bean(name = "agentTaskExecutor")
    @Qualifier("agentTaskExecutor")
    public TaskExecutor agentTaskExecutor(AgentProperties properties) {
        int coreSize = Math.max(1, properties.getExecutorCorePoolSize());
        int maxSize = Math.max(coreSize, properties.getExecutorMaxPoolSize());
        int queueCapacity = Math.max(1, properties.getExecutorQueueCapacity());

        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(coreSize);
        executor.setMaxPoolSize(maxSize);
        executor.setQueueCapacity(queueCapacity);
        executor.setThreadFactory(Thread.ofVirtual().name("creatoros-agent-", 0).factory());
        executor.setRejectedExecutionHandler(new ThreadPoolExecutor.AbortPolicy());
        executor.setWaitForTasksToCompleteOnShutdown(false);
        executor.initialize();
        return executor;
    }
}
