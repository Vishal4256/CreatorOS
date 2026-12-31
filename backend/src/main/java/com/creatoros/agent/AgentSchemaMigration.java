package com.creatoros.agent;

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
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Ensures H2 CHECK constraints on agent_runs.workflow_mode and agent_steps.agent_role
 * stay synchronized when new workflows or specialized roles are introduced across milestones.
 */
@Component
@Order(1)
public class AgentSchemaMigration implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AgentSchemaMigration.class);
    static final String WORKFLOW_MODE_CONSTRAINT = "CHK_AGENT_RUNS_WORKFLOW_MODE";
    static final String AGENT_ROLE_CONSTRAINT = "CHK_AGENT_STEPS_AGENT_ROLE";

    private final DataSource dataSource;

    public AgentSchemaMigration(DataSource dataSource) {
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

            migrateEnumColumnConstraint(
                    connection,
                    "AGENT_RUNS",
                    "WORKFLOW_MODE",
                    WORKFLOW_MODE_CONSTRAINT,
                    Arrays.stream(AgentWorkflowMode.values()).map(Enum::name).toList()
            );

            migrateEnumColumnConstraint(
                    connection,
                    "AGENT_STEPS",
                    "AGENT_ROLE",
                    AGENT_ROLE_CONSTRAINT,
                    Arrays.stream(AgentRole.values()).map(Enum::name).toList()
            );
        }
    }

    private void migrateEnumColumnConstraint(
            Connection connection,
            String tableName,
            String columnName,
            String newConstraintName,
            List<String> enumValues
    ) throws SQLException {
        if (!tableExists(connection, tableName)) {
            return;
        }

        List<ColumnConstraint> constraints = findColumnCheckConstraints(connection, tableName, columnName);
        boolean needsMigration = constraints.stream().anyMatch(
                constraint -> !containsAllValues(constraint.checkClause(), enumValues)
        );

        if (!needsMigration) {
            return;
        }

        try (Statement statement = connection.createStatement()) {
            for (ColumnConstraint constraint : constraints) {
                String safeName = constraint.name().replace("\"", "\"\"");
                statement.execute("ALTER TABLE " + tableName.toLowerCase(Locale.ROOT)
                        + " DROP CONSTRAINT IF EXISTS \"" + safeName + "\"");
            }

            String allowedList = enumValues.stream()
                    .map(value -> "'" + value + "'")
                    .collect(Collectors.joining(", "));
            statement.execute(
                    "ALTER TABLE " + tableName.toLowerCase(Locale.ROOT)
                            + " ADD CONSTRAINT " + newConstraintName
                            + " CHECK (" + columnName.toLowerCase(Locale.ROOT) + " IN (" + allowedList + "))"
            );
        }

        log.info("Updated H2 {}.{} CHECK constraint to support all {} enum values.",
                tableName.toLowerCase(Locale.ROOT),
                columnName.toLowerCase(Locale.ROOT),
                enumValues.size());
    }

    private boolean tableExists(Connection connection, String tableName) throws SQLException {
        String sql = """
                SELECT COUNT(*)
                FROM INFORMATION_SCHEMA.TABLES
                WHERE UPPER(TABLE_NAME) = ?
                """;
        try (PreparedStatement ps = connection.prepareStatement(sql)) {
            ps.setString(1, tableName);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() && rs.getInt(1) > 0;
            }
        }
    }

    private List<ColumnConstraint> findColumnCheckConstraints(
            Connection connection,
            String tableName,
            String columnName
    ) throws SQLException {
        String sql = """
                SELECT tc.CONSTRAINT_NAME, cc.CHECK_CLAUSE
                FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS tc
                JOIN INFORMATION_SCHEMA.CHECK_CONSTRAINTS cc
                  ON tc.CONSTRAINT_SCHEMA = cc.CONSTRAINT_SCHEMA
                 AND tc.CONSTRAINT_NAME = cc.CONSTRAINT_NAME
                WHERE UPPER(tc.TABLE_NAME) = ?
                  AND tc.CONSTRAINT_TYPE = 'CHECK'
                """;
        List<ColumnConstraint> constraints = new ArrayList<>();
        try (PreparedStatement ps = connection.prepareStatement(sql)) {
            ps.setString(1, tableName);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    String name = rs.getString("CONSTRAINT_NAME");
                    String clause = rs.getString("CHECK_CLAUSE");
                    if (clause != null && clause.toUpperCase(Locale.ROOT).contains(columnName)) {
                        constraints.add(new ColumnConstraint(name, clause));
                    }
                }
            }
        }
        return constraints;
    }

    private boolean containsAllValues(String checkClause, List<String> enumValues) {
        String normalized = checkClause.toUpperCase(Locale.ROOT);
        for (String value : enumValues) {
            if (!normalized.contains("'" + value.toUpperCase(Locale.ROOT) + "'")) {
                return false;
            }
        }
        return true;
    }

    private record ColumnConstraint(String name, String checkClause) {
    }
}
