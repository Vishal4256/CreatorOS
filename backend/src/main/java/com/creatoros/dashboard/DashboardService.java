package com.creatoros.dashboard;

import com.creatoros.agent.AgentCatalogService;
import com.creatoros.agent.AgentRunDtos.AgentRunSummaryResponse;
import com.creatoros.agent.AgentRunPersistenceService;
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
    private final AgentCatalogService agentCatalogService;
    private final AgentRunPersistenceService agentRunPersistenceService;

    public DashboardService(
            ProjectRepository projectRepository,
            AgentCatalogService agentCatalogService,
            AgentRunPersistenceService agentRunPersistenceService
    ) {
        this.projectRepository = projectRepository;
        this.agentCatalogService = agentCatalogService;
        this.agentRunPersistenceService = agentRunPersistenceService;
    }

    public DashboardOverviewResponse getOverview() {
        long totalProjects = projectRepository.count();
        long videosPublished = projectRepository.countByStatus(ProjectStatus.PUBLISHED);
        List<ProjectResponse> recentProjects = projectRepository
                .findTop5ByOrderByUpdatedAtDescIdDesc()
                .stream()
                .map(ProjectResponse::from)
                .toList();

        boolean agentAvailable = agentCatalogService.isExecutionAvailable();
        List<AgentRunSummaryResponse> recentAgentRuns = agentRunPersistenceService.findRecentWorkspaceRuns(5);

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
                agentAvailable,
                recentAgentRuns
        );
    }
}
