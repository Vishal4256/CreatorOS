package com.creatoros.project;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProjectRepository extends JpaRepository<Project, Long> {

    List<Project> findAllByOrderByUpdatedAtDescIdDesc();

    List<Project> findByStatusOrderByUpdatedAtDescIdDesc(ProjectStatus status);

    List<Project> findTop5ByOrderByUpdatedAtDescIdDesc();

    long countByStatus(ProjectStatus status);
}
