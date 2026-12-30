package com.creatoros.project;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import javax.sql.DataSource;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
class ProjectStatusSchemaMigrationTest {

    @Autowired
    private DataSource dataSource;

    @Autowired
    private ProjectStatusSchemaMigration migration;

    @Autowired
    private ProjectRepository projectRepository;

    @BeforeEach
    void setUp() {
        projectRepository.deleteAll();
    }

    @Test
    void migratesLegacySixStatusCheckConstraintIdempotentlyWhilePreservingRecords() throws Exception {
        Project legacyProject = projectRepository.saveAndFlush(
                new Project("Milestone 1 Legacy Video", "Engineering", null, null, ProjectStatus.IDEA)
        );

        try (Connection connection = dataSource.getConnection();
             Statement statement = connection.createStatement()) {

            // Drop any existing status check constraints and restore the Milestone 1 6-value constraint
            String findSql = """
                    SELECT tc.CONSTRAINT_NAME
                    FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS tc
                    JOIN INFORMATION_SCHEMA.CHECK_CONSTRAINTS cc
                      ON tc.CONSTRAINT_SCHEMA = cc.CONSTRAINT_SCHEMA
                     AND tc.CONSTRAINT_NAME = cc.CONSTRAINT_NAME
                    WHERE UPPER(tc.TABLE_NAME) = 'PROJECTS'
                      AND tc.CONSTRAINT_TYPE = 'CHECK'
                      AND UPPER(cc.CHECK_CLAUSE) LIKE '%STATUS%'
                    """;
            try (PreparedStatement ps = connection.prepareStatement(findSql);
                 ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    String constraintName = rs.getString("CONSTRAINT_NAME").replace("\"", "\"\"");
                    statement.execute("ALTER TABLE projects DROP CONSTRAINT IF EXISTS \"" + constraintName + "\"");
                }
            }

            statement.execute("""
                    ALTER TABLE projects ADD CONSTRAINT LEGACY_STATUS_CHECK
                    CHECK (status IN ('IDEA', 'SCRIPTING', 'STORYBOARD', 'EDITING', 'PACKAGING', 'PUBLISHED'))
                    """);
        }

        // Run migration twice to prove idempotency
        migration.migrateIfNeeded();
        migration.migrateIfNeeded();

        Project loaded = projectRepository.findById(legacyProject.getId()).orElseThrow();
        assertEquals(ProjectStatus.IDEA, loaded.getStatus());

        loaded.changeStatus(ProjectStatus.VISUAL_PRODUCTION);
        Project updated = projectRepository.saveAndFlush(loaded);
        assertEquals(ProjectStatus.VISUAL_PRODUCTION, updated.getStatus());

        updated.changeStatus(ProjectStatus.READY_TO_PUBLISH);
        Project ready = projectRepository.saveAndFlush(updated);
        assertEquals(ProjectStatus.READY_TO_PUBLISH, ready.getStatus());
    }
}
