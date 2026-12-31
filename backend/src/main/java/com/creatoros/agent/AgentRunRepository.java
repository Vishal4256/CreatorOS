package com.creatoros.agent;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AgentRunRepository extends JpaRepository<AgentRun, Long> {

    List<AgentRun> findByProjectIdOrderByCreatedAtDescIdDesc(Long projectId);

    Optional<AgentRun> findByIdAndProjectId(Long id, Long projectId);

    boolean existsByProjectIdAndWorkflowModeAndStatusIn(
            Long projectId,
            AgentWorkflowMode workflowMode,
            Collection<AgentRunStatus> statuses
    );

    List<AgentRun> findByStatusIn(Collection<AgentRunStatus> statuses);

    @Query("SELECT r FROM AgentRun r JOIN FETCH r.project ORDER BY r.updatedAt DESC, r.id DESC")
    List<AgentRun> findRecentWithProject(Pageable pageable);

    @Modifying
    @Query("DELETE FROM AgentRun r WHERE r.project.id = :projectId")
    void deleteByProjectId(@Param("projectId") Long projectId);
}
