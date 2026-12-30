package com.creatoros.project;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;
import javax.sql.DataSource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

/**
 * Ensures any legacy Hibernate-generated CHECK constraint on projects.status
 * in an existing H2 database allows all 10 ProjectStatus lifecycle values.
 */
@Component
public class ProjectStatusSchemaMigration implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(ProjectStatusSchemaMigration.class);
    static final String STATUS_CONSTRAINT_NAME = "CHK_PROJECTS_STATUS";

    private final DataSource dataSource;

    public ProjectStatusSchemaMigration(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @Override
    public void run(ApplicationArguments args) throws Exception {
        migrateIfNeeded();
    }

    public void migrateIfNeeded() throws SQLException {
        try (Connection connection = dataSource.getConnection()) {
            String product = connection.getMetaData().getDatabaseProductName();
            if (product == null || !product.toUpperCase(Locale.ROOT).contains("H2")) {
                return;
            }

            if (!projectsTableExists(connection)) {
                return;
            }

            List<StatusConstraint> statusConstraints = findStatusCheckConstraints(connection);
            boolean needsMigration = statusConstraints.stream().anyMatch(
                    constraint -> !containsAllStatuses(constraint.checkClause())
            );

            if (!needsMigration) {
                return;
            }

            try (Statement statement = connection.createStatement()) {
                for (StatusConstraint constraint : statusConstraints) {
                    String safeName = constraint.name().replace("\"", "\"\"");
                    statement.execute("ALTER TABLE projects DROP CONSTRAINT IF EXISTS \"" + safeName + "\"");
                }

                String allowedValues = Arrays.stream(ProjectStatus.values())
                        .map(status -> "'" + status.name() + "'")
                        .collect(Collectors.joining(", "));
                statement.execute(
                        "ALTER TABLE projects ADD CONSTRAINT " + STATUS_CONSTRAINT_NAME
                                + " CHECK (status IN (" + allowedValues + "))"
                );
            }

            log.info("Updated H2 projects.status CHECK constraint to support all {} ProjectStatus values.",
                    ProjectStatus.values().length);
        }
    }

    private boolean projectsTableExists(Connection connection) throws SQLException {
        String sql = """
                SELECT COUNT(*)
                FROM INFORMATION_SCHEMA.TABLES
                WHERE UPPER(TABLE_NAME) = 'PROJECTS'
                """;
        try (PreparedStatement ps = connection.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            return rs.next() && rs.getInt(1) > 0;
        }
    }

    private List<StatusConstraint> findStatusCheckConstraints(Connection connection) throws SQLException {
        String sql = """
                SELECT tc.CONSTRAINT_NAME, cc.CHECK_CLAUSE
                FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS tc
                JOIN INFORMATION_SCHEMA.CHECK_CONSTRAINTS cc
                  ON tc.CONSTRAINT_SCHEMA = cc.CONSTRAINT_SCHEMA
                 AND tc.CONSTRAINT_NAME = cc.CONSTRAINT_NAME
                WHERE UPPER(tc.TABLE_NAME) = 'PROJECTS'
                  AND tc.CONSTRAINT_TYPE = 'CHECK'
                """;
        List<StatusConstraint> constraints = new ArrayList<>();
        try (PreparedStatement ps = connection.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                String name = rs.getString("CONSTRAINT_NAME");
                String clause = rs.getString("CHECK_CLAUSE");
                if (clause != null && clause.toUpperCase(Locale.ROOT).contains("STATUS")) {
                    constraints.add(new StatusConstraint(name, clause));
                }
            }
        }
        return constraints;
    }

    private boolean containsAllStatuses(String checkClause) {
        String normalized = checkClause.toUpperCase(Locale.ROOT);
        for (ProjectStatus status : ProjectStatus.values()) {
            if (!normalized.contains("'" + status.name() + "'")) {
                return false;
            }
        }
        return true;
    }

    private record StatusConstraint(String name, String checkClause) {
    }
}
