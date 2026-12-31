package com.creatoros.packaging;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface VideoPackageRepository extends JpaRepository<VideoPackage, Long> {

    Optional<VideoPackage> findByProjectId(Long projectId);

    boolean existsByProjectId(Long projectId);

    @Modifying
    @Query("UPDATE VideoPackage v SET v.linkedScriptId = null WHERE v.project.id = :projectId AND v.linkedScriptId = :scriptId")
    void clearLinkedScript(@Param("projectId") Long projectId, @Param("scriptId") Long scriptId);

    @Modifying
    @Query("DELETE FROM VideoPackage v WHERE v.project.id = :projectId")
    void deleteByProjectId(@Param("projectId") Long projectId);
}
