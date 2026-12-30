package com.creatoros.dashboard;

import com.creatoros.project.ProjectDtos.ProjectResponse;
import com.creatoros.project.ProjectRepository;
import com.creatoros.project.ProjectStatus;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class DashboardService {

    private final ProjectRepository projectRepository;

    public DashboardService(ProjectRepository projectRepository) {
        this.projectRepository = projectRepository;
    }

    public DashboardOverviewResponse getOverview() {
        long totalProjects = projectRepository.count();
        long videosPublished = projectRepository.countByStatus(ProjectStatus.PUBLISHED);
        List<ProjectResponse> recentProjects = projectRepository
                .findTop5ByOrderByUpdatedAtDescIdDesc()
                .stream()
                .map(ProjectResponse::from)
                .toList();

        return new DashboardOverviewResponse(
                "LOCAL_WORKSPACE",
                totalProjects,
                videosPublished,
                recentProjects,
                false,
                false,
                null,
                null,
                List.of(),
                false,
                List.of()
        );
    }
}
