package com.creatoros.dashboard;

import com.creatoros.agent.AgentRunDtos.AgentRunSummaryResponse;
import com.creatoros.project.ProjectDtos.ProjectResponse;
import java.util.List;

/**
 * Truth-based workspace overview payload. Unimplemented external integrations
 * explicitly report unavailable status and null/empty values rather than defaults.
 */
public record DashboardOverviewResponse(
        String workspaceScope,
        long totalProjects,
        long videosPublished,
        List<ProjectResponse> recentProjects,
        boolean youtubeConnected,
        boolean analyticsAvailable,
        Long totalViews,
        Double averageEngagement,
        List<Object> weeklyAnalytics,
        boolean agentExecutionAvailable,
        List<AgentRunSummaryResponse> recentAgentRuns
) {
}
