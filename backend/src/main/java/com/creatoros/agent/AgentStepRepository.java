package com.creatoros.agent;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AgentStepRepository extends JpaRepository<AgentStep, Long> {

    List<AgentStep> findByAgentRunIdOrderByStepOrderAscIdAsc(Long agentRunId);

    List<AgentStep> findByAgentRunIdAndStatusIn(Long agentRunId, Collection<AgentStepStatus> statuses);

    Optional<AgentStep> findFirstByAgentRunIdAndAgentRoleOrderByStepOrderDescIdDesc(
            Long agentRunId,
            AgentRole agentRole
    );

    @Modifying
    @Query("DELETE FROM AgentStep s WHERE s.agentRun.id IN (SELECT r.id FROM AgentRun r WHERE r.project.id = :projectId)")
    void deleteByProjectId(@Param("projectId") Long projectId);
}
