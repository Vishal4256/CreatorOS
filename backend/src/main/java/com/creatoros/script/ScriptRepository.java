package com.creatoros.script;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ScriptRepository extends JpaRepository<Script, Long> {

    List<Script> findByProjectIdOrderByUpdatedAtDescIdDesc(Long projectId);

    Optional<Script> findByIdAndProjectId(Long id, Long projectId);

    void deleteByProjectId(Long projectId);
}
