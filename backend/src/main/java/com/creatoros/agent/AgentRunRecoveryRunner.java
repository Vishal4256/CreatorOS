package com.creatoros.agent;

import java.time.Instant;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Reconciles orphaned PENDING or RUNNING agent executions left behind after a backend
 * restart so stale runs never remain permanently active.
 */
@Component
@Order(2)
public class AgentRunRecoveryRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AgentRunRecoveryRunner.class);
    private static final String INTERRUPTED_MESSAGE = "Execution interrupted by backend restart.";

    private final AgentRunRepository agentRunRepository;
    private final AgentStepRepository agentStepRepository;

    public AgentRunRecoveryRunner(
            AgentRunRepository agentRunRepository,
            AgentStepRepository agentStepRepository
    ) {
        this.agentRunRepository = agentRunRepository;
        this.agentStepRepository = agentStepRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        recoverInterruptedRuns();
    }

    public int recoverInterruptedRuns() {
        List<AgentRun> unfinishedRuns = agentRunRepository.findByStatusIn(
                List.of(AgentRunStatus.PENDING, AgentRunStatus.RUNNING)
        );
        if (unfinishedRuns.isEmpty()) {
            return 0;
        }

        Instant now = Instant.now();
        for (AgentRun run : unfinishedRuns) {
            run.setStatus(AgentRunStatus.FAILED);
            run.setErrorMessage(INTERRUPTED_MESSAGE);
            run.setCompletedAt(now);

            List<AgentStep> activeSteps = agentStepRepository.findByAgentRunIdAndStatusIn(
                    run.getId(),
                    List.of(AgentStepStatus.PENDING, AgentStepStatus.RUNNING)
            );
            for (AgentStep step : activeSteps) {
                step.setStatus(AgentStepStatus.FAILED);
                step.setErrorMessage(INTERRUPTED_MESSAGE);
                if (step.getStartedAt() != null && step.getCompletedAt() == null) {
                    step.setCompletedAt(now);
                    step.setDurationMs(Math.max(0L, now.toEpochMilli() - step.getStartedAt().toEpochMilli()));
                }
            }
            agentStepRepository.saveAll(activeSteps);
        }

        agentRunRepository.saveAll(unfinishedRuns);
        agentRunRepository.flush();
        log.warn("Marked {} interrupted agent run(s) as FAILED during startup recovery.", unfinishedRuns.size());
        return unfinishedRuns.size();
    }
}
