package com.creatoros.agent;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.creatoros.project.Project;
import com.creatoros.project.ProjectRepository;
import com.creatoros.project.ProjectStatus;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
class AgentSchemaMigrationTest {

    @Autowired
    private DataSource dataSource;

    @Autowired
    private AgentSchemaMigration migration;

    @Autowired
    private AgentStepRepository agentStepRepository;

    @Autowired
    private AgentRunRepository agentRunRepository;

    @Autowired
    private ProjectRepository projectRepository;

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
        projectRepository.deleteAll();
    }

    @Test
    void migratesLegacyPhase4aWorkflowModeConstraintIdempotentlyWhilePreservingRuns() throws Exception {
        Project project = projectRepository.saveAndFlush(
                new Project("Migration Target", "Engineering", "Tutorial", null, ProjectStatus.IDEA)
        );
        AgentRun legacyRun = agentRunRepository.saveAndFlush(new AgentRun(
                project,
                AgentWorkflowMode.FULL_PIPELINE,
                "Phase 4A saved run",
                null,
                "GEMINI",
                "gemini-3.5-flash"
        ));

        try (Connection connection = dataSource.getConnection();
             Statement statement = connection.createStatement()) {

            String findSql = """
                    SELECT tc.CONSTRAINT_NAME
                    FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS tc
                    JOIN INFORMATION_SCHEMA.CHECK_CONSTRAINTS cc
                      ON tc.CONSTRAINT_SCHEMA = cc.CONSTRAINT_SCHEMA
                     AND tc.CONSTRAINT_NAME = cc.CONSTRAINT_NAME
                    WHERE UPPER(tc.TABLE_NAME) = 'AGENT_RUNS'
                      AND tc.CONSTRAINT_TYPE = 'CHECK'
                      AND UPPER(cc.CHECK_CLAUSE) LIKE '%WORKFLOW_MODE%'
                    """;
            try (PreparedStatement ps = connection.prepareStatement(findSql);
                 ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    String constraintName = rs.getString("CONSTRAINT_NAME").replace("\"", "\"\"");
                    statement.execute("ALTER TABLE agent_runs DROP CONSTRAINT IF EXISTS \"" + constraintName + "\"");
                }
            }

            statement.execute("""
                    ALTER TABLE agent_runs ADD CONSTRAINT LEGACY_WORKFLOW_MODE_CHECK
                    CHECK (workflow_mode IN ('FULL_PIPELINE', 'RESEARCH_ONLY', 'RESEARCH_AND_IDEA', 'SCRIPT_FROM_CONTEXT'))
                    """);
        }

        // Idempotent migration execution
        migration.migrateIfNeeded();
        migration.migrateIfNeeded();

        AgentRun reloaded = agentRunRepository.findById(legacyRun.getId()).orElseThrow();
        assertEquals(AgentWorkflowMode.FULL_PIPELINE, reloaded.getWorkflowMode());

        AgentRun completePackageRun = agentRunRepository.saveAndFlush(new AgentRun(
                project,
                AgentWorkflowMode.COMPLETE_PACKAGE,
                "Phase 4B complete video package",
                null,
                "GEMINI",
                "gemini-3.5-flash"
        ));
        assertEquals(AgentWorkflowMode.COMPLETE_PACKAGE, completePackageRun.getWorkflowMode());

        AgentRun hookRun = agentRunRepository.saveAndFlush(new AgentRun(
                project,
                AgentWorkflowMode.HOOK_OPTIMIZER,
                "Phase 4B hook optimization",
                null,
                "GEMINI",
                "gemini-3.5-flash"
        ));
        assertEquals(AgentWorkflowMode.HOOK_OPTIMIZER, hookRun.getWorkflowMode());
    }
}
