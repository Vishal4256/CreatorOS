package com.creatoros.agent;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.creatoros.project.Project;
import com.creatoros.project.ProjectRepository;
import com.creatoros.project.ProjectService;
import com.creatoros.project.ProjectStatus;
import com.creatoros.script.Script;
import com.creatoros.script.ScriptRepository;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
class AgentPersistenceLifecycleTest {

    @Autowired
    private ProjectService projectService;

    @Autowired
    private ProjectRepository projectRepository;

    @Autowired
    private ScriptRepository scriptRepository;

    @Autowired
    private AgentRunRepository agentRunRepository;

    @Autowired
    private AgentStepRepository agentStepRepository;

    @Autowired
    private AgentRunRecoveryRunner recoveryRunner;

    @BeforeEach
    void setUp() {
        cleanDatabase();
    }

    @AfterEach
    void tearDown() {
        cleanDatabase();
    }

    private void cleanDatabase() {
        agentStepRepository.deleteAll();
        agentRunRepository.deleteAll();
        scriptRepository.deleteAll();
        projectRepository.deleteAll();
    }

    @Test
    void deletingProjectCascadesAndCleansAssociatedAgentRunsStepsAndScripts() {
        Project project = projectRepository.saveAndFlush(
                new Project("Cascade Delete Target", "Engineering", "Tutorial", null, ProjectStatus.IDEA)
        );
        scriptRepository.saveAndFlush(
                new Script(project, "Draft Script", "Hook", "Intro", "Main", "End", "CTA")
        );

        AgentRun run = new AgentRun(
                project,
                AgentWorkflowMode.FULL_PIPELINE,
                "Generate full pipeline",
                null,
                "GEMINI",
                "gemini-3.5-flash"
        );
        run.setStatus(AgentRunStatus.COMPLETED);
        AgentRun savedRun = agentRunRepository.saveAndFlush(run);

        agentStepRepository.saveAllAndFlush(List.of(
                new AgentStep(savedRun, 1, AgentRole.MANAGER, AgentStepStatus.COMPLETED, "Plan"),
                new AgentStep(savedRun, 2, AgentRole.RESEARCH, AgentStepStatus.COMPLETED, "Research")
        ));

        projectService.deleteProject(project.getId());

        assertFalse(projectRepository.existsById(project.getId()));
        assertTrue(scriptRepository.findByProjectIdOrderByUpdatedAtDescIdDesc(project.getId()).isEmpty());
        assertTrue(agentRunRepository.findByProjectIdOrderByCreatedAtDescIdDesc(project.getId()).isEmpty());
        assertTrue(agentStepRepository.findByAgentRunIdOrderByStepOrderAscIdAsc(savedRun.getId()).isEmpty());
    }

    @Test
    void startupRecoveryMarksInterruptedRunsAsFailedWhilePreservingCompletedSteps() {
        Project project = projectRepository.saveAndFlush(
                new Project("Recovery Project", "AI", "Explainer", null, ProjectStatus.RESEARCH)
        );
        AgentRun interruptedRun = new AgentRun(
                project,
                AgentWorkflowMode.FULL_PIPELINE,
                "Interrupted pipeline",
                null,
                "GEMINI",
                "gemini-3.5-flash"
        );
        interruptedRun.setStatus(AgentRunStatus.RUNNING);
        AgentRun savedRun = agentRunRepository.saveAndFlush(interruptedRun);

        AgentStep completedStep = new AgentStep(
                savedRun, 1, AgentRole.MANAGER, AgentStepStatus.COMPLETED, "Plan"
        );
        completedStep.setOutputJson("{\"interpretedGoal\":\"Goal\"}");

        AgentStep runningStep = new AgentStep(
                savedRun, 2, AgentRole.RESEARCH, AgentStepStatus.RUNNING, "Research"
        );
        AgentStep pendingStep = new AgentStep(
                savedRun, 3, AgentRole.IDEA, AgentStepStatus.PENDING, "Idea"
        );
        agentStepRepository.saveAllAndFlush(List.of(completedStep, runningStep, pendingStep));

        int recoveredCount = recoveryRunner.recoverInterruptedRuns();

        assertEquals(1, recoveredCount);
        AgentRun reloadedRun = agentRunRepository.findById(savedRun.getId()).orElseThrow();
        assertEquals(AgentRunStatus.FAILED, reloadedRun.getStatus());
        assertNotNull(reloadedRun.getCompletedAt());
        assertTrue(reloadedRun.getErrorMessage().contains("restart"));

        List<AgentStep> reloadedSteps = agentStepRepository.findByAgentRunIdOrderByStepOrderAscIdAsc(savedRun.getId());
        assertEquals(AgentStepStatus.COMPLETED, reloadedSteps.get(0).getStatus());
        assertEquals("{\"interpretedGoal\":\"Goal\"}", reloadedSteps.get(0).getOutputJson());
        assertEquals(AgentStepStatus.FAILED, reloadedSteps.get(1).getStatus());
        assertEquals(AgentStepStatus.FAILED, reloadedSteps.get(2).getStatus());
    }
}
