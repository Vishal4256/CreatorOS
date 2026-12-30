package com.creatoros.project;

import com.creatoros.common.ResourceNotFoundException;
import com.creatoros.project.ProjectDtos.CreateProjectRequest;
import com.creatoros.project.ProjectDtos.ProjectResponse;
import com.creatoros.project.ProjectDtos.UpdateProjectRequest;
import java.util.List;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final ApplicationEventPublisher eventPublisher;

    public ProjectService(
            ProjectRepository projectRepository,
            ApplicationEventPublisher eventPublisher
    ) {
        this.projectRepository = projectRepository;
        this.eventPublisher = eventPublisher;
    }

    @Transactional(readOnly = true)
    public List<ProjectResponse> listProjects(ProjectStatus status) {
        List<Project> projects = status == null
                ? projectRepository.findAllByOrderByUpdatedAtDescIdDesc()
                : projectRepository.findByStatusOrderByUpdatedAtDescIdDesc(status);

        return projects.stream().map(ProjectResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public ProjectResponse getProject(Long id) {
        return ProjectResponse.from(findEntity(id));
    }

    public ProjectResponse createProject(CreateProjectRequest request) {
        Project project = new Project(
                request.title().trim(),
                request.category().trim(),
                normalizeOptional(request.format()),
                normalizeOptional(request.notes()),
                request.status()
        );
        Project saved = projectRepository.saveAndFlush(project);
        return ProjectResponse.from(saved);
    }

    public ProjectResponse updateProject(Long id, UpdateProjectRequest request) {
        Project project = findEntity(id);

        if (request.title() != null) {
            project.setTitle(request.title().trim());
        }
        if (request.category() != null) {
            project.setCategory(request.category().trim());
        }
        if (request.format() != null) {
            project.setFormat(normalizeOptional(request.format()));
        }
        if (request.notes() != null) {
            project.setNotes(normalizeOptional(request.notes()));
        }
        if (request.status() != null) {
            project.changeStatus(request.status());
        }

        Project saved = projectRepository.saveAndFlush(project);
        return ProjectResponse.from(saved);
    }

    public void deleteProject(Long id) {
        Project project = findEntity(id);
        eventPublisher.publishEvent(new ProjectDeletingEvent(id));
        projectRepository.delete(project);
        projectRepository.flush();
    }

    private Project findEntity(Long id) {
        return projectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found with id: " + id));
    }

    private String normalizeOptional(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
