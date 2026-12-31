package com.creatoros.script;

import com.creatoros.common.ConflictException;
import com.creatoros.common.ResourceNotFoundException;
import com.creatoros.project.Project;
import com.creatoros.project.ProjectRepository;
import com.creatoros.script.ScriptDtos.CreateScriptRequest;
import com.creatoros.script.ScriptDtos.ScriptResponse;
import com.creatoros.script.ScriptDtos.UpdateScriptRequest;
import java.util.List;
import java.util.Objects;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class ScriptService {

    private final ScriptRepository scriptRepository;
    private final ProjectRepository projectRepository;
    private final ApplicationEventPublisher eventPublisher;

    public ScriptService(
            ScriptRepository scriptRepository,
            ProjectRepository projectRepository,
            ApplicationEventPublisher eventPublisher
    ) {
        this.scriptRepository = scriptRepository;
        this.projectRepository = projectRepository;
        this.eventPublisher = eventPublisher;
    }

    @Transactional(readOnly = true)
    public List<ScriptResponse> listScripts(Long projectId) {
        assertProjectExists(projectId);
        return scriptRepository.findByProjectIdOrderByUpdatedAtDescIdDesc(projectId)
                .stream()
                .map(ScriptResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public ScriptResponse getScript(Long projectId, Long scriptId) {
        return ScriptResponse.from(findOwnedScript(projectId, scriptId));
    }

    public ScriptResponse createScript(Long projectId, CreateScriptRequest request) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found with id: " + projectId));

        Script script = new Script(
                project,
                request.title().trim(),
                request.hook(),
                request.introduction(),
                request.mainContent(),
                request.conclusion(),
                request.callToAction()
        );
        Script saved = scriptRepository.saveAndFlush(script);
        return ScriptResponse.from(saved);
    }

    public ScriptResponse updateScript(Long projectId, Long scriptId, UpdateScriptRequest request) {
        Script script = findOwnedScript(projectId, scriptId);

        if (!Objects.equals(script.getVersion(), request.version())) {
            throw new ConflictException(
                    "This script has newer saved changes on the server. Reload the latest version before saving.",
                    script.getVersion(),
                    script.getUpdatedAt()
            );
        }

        boolean changed = false;

        if (request.title() != null) {
            String nextTitle = request.title().trim();
            if (!Objects.equals(script.getTitle(), nextTitle)) {
                script.setTitle(nextTitle);
                changed = true;
            }
        }
        if (request.hook() != null && !Objects.equals(script.getHook(), request.hook())) {
            script.setHook(request.hook());
            changed = true;
        }
        if (request.introduction() != null
                && !Objects.equals(script.getIntroduction(), request.introduction())) {
            script.setIntroduction(request.introduction());
            changed = true;
        }
        if (request.mainContent() != null
                && !Objects.equals(script.getMainContent(), request.mainContent())) {
            script.setMainContent(request.mainContent());
            changed = true;
        }
        if (request.conclusion() != null
                && !Objects.equals(script.getConclusion(), request.conclusion())) {
            script.setConclusion(request.conclusion());
            changed = true;
        }
        if (request.callToAction() != null
                && !Objects.equals(script.getCallToAction(), request.callToAction())) {
            script.setCallToAction(request.callToAction());
            changed = true;
        }

        if (!changed) {
            return ScriptResponse.from(script);
        }

        Script saved = scriptRepository.saveAndFlush(script);
        return ScriptResponse.from(saved);
    }

    public void deleteScript(Long projectId, Long scriptId) {
        Script script = findOwnedScript(projectId, scriptId);
        eventPublisher.publishEvent(new ScriptDeletingEvent(projectId, scriptId));
        scriptRepository.delete(script);
        scriptRepository.flush();
    }

    private void assertProjectExists(Long projectId) {
        if (!projectRepository.existsById(projectId)) {
            throw new ResourceNotFoundException("Project not found with id: " + projectId);
        }
    }

    private Script findOwnedScript(Long projectId, Long scriptId) {
        assertProjectExists(projectId);
        return scriptRepository.findByIdAndProjectId(scriptId, projectId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Script " + scriptId + " not found for project " + projectId
                ));
    }
}
