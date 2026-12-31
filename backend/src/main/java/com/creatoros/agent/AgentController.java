package com.creatoros.agent;

import com.creatoros.agent.AgentRunDtos.AgentCatalogResponse;
import com.creatoros.agent.AgentRunDtos.AgentRunResponse;
import com.creatoros.agent.AgentRunDtos.AgentRunSummaryResponse;
import com.creatoros.agent.AgentRunDtos.ApplyAgentScriptRequest;
import com.creatoros.agent.AgentRunDtos.ApplyAgentScriptResponse;
import com.creatoros.agent.AgentRunDtos.SaveRunToPackageRequest;
import com.creatoros.agent.AgentRunDtos.StartAgentRunRequest;
import com.creatoros.packaging.VideoPackageDtos.VideoPackageResponse;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
public class AgentController {

    private final AgentCatalogService catalogService;
    private final AgentOrchestratorService orchestratorService;
    private final AgentPackageImportService packageImportService;

    public AgentController(
            AgentCatalogService catalogService,
            AgentOrchestratorService orchestratorService,
            AgentPackageImportService packageImportService
    ) {
        this.catalogService = catalogService;
        this.orchestratorService = orchestratorService;
        this.packageImportService = packageImportService;
    }

    @GetMapping("/api/agents")
    public AgentCatalogResponse getAgentCatalog() {
        return catalogService.getCatalog();
    }

    @GetMapping("/api/projects/{projectId}/agent-runs")
    public List<AgentRunSummaryResponse> listProjectRuns(@PathVariable Long projectId) {
        return orchestratorService.listRunsForProject(projectId);
    }

    @PostMapping("/api/projects/{projectId}/agent-runs")
    public ResponseEntity<AgentRunResponse> startRun(
            @PathVariable Long projectId,
            @Valid @RequestBody StartAgentRunRequest request
    ) {
        AgentRunResponse created = orchestratorService.startRun(projectId, request);
        URI location = ServletUriComponentsBuilder
                .fromCurrentRequest()
                .path("/{runId}")
                .buildAndExpand(created.id())
                .toUri();
        return ResponseEntity.accepted().location(location).body(created);
    }

    @GetMapping("/api/projects/{projectId}/agent-runs/{runId}")
    public AgentRunResponse getRunDetail(
            @PathVariable Long projectId,
            @PathVariable Long runId
    ) {
        return orchestratorService.getRunDetail(projectId, runId);
    }

    @GetMapping(value = "/api/projects/{projectId}/agent-runs/{runId}/events",
            produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamRunEvents(
            @PathVariable Long projectId,
            @PathVariable Long runId
    ) {
        return orchestratorService.subscribeToRunEvents(projectId, runId);
    }

    @PostMapping("/api/projects/{projectId}/agent-runs/{runId}/cancel")
    public AgentRunResponse cancelRun(
            @PathVariable Long projectId,
            @PathVariable Long runId
    ) {
        return orchestratorService.cancelRun(projectId, runId);
    }

    @PostMapping("/api/projects/{projectId}/agent-runs/{runId}/apply-script")
    public ResponseEntity<ApplyAgentScriptResponse> applyScriptToStudio(
            @PathVariable Long projectId,
            @PathVariable Long runId,
            @Valid @RequestBody(required = false) ApplyAgentScriptRequest request
    ) {
        ApplyAgentScriptResponse response = orchestratorService.applyScriptOutput(projectId, runId, request);
        return ResponseEntity.status(201).body(response);
    }

    @PostMapping("/api/projects/{projectId}/agent-runs/{runId}/save-to-package")
    public VideoPackageResponse saveDeliverablesToPackage(
            @PathVariable Long projectId,
            @PathVariable Long runId,
            @Valid @RequestBody SaveRunToPackageRequest request
    ) {
        return packageImportService.saveSelectedDeliverables(projectId, runId, request);
    }
}
