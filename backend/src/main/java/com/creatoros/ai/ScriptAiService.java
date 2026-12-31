package com.creatoros.ai;

import com.creatoros.ai.ScriptAiDtos.AiStatusResponse;
import com.creatoros.ai.ScriptAiDtos.ScriptAiAssistRequest;
import com.creatoros.ai.ScriptAiDtos.ScriptAiAssistResponse;
import com.creatoros.common.ResourceNotFoundException;
import com.creatoros.project.Project;
import com.creatoros.project.ProjectRepository;
import com.creatoros.script.ScriptRepository;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

/**
 * Coordinates AI script assistance requests without persisting unaccepted preview content.
 */
@Service
public class ScriptAiService {

    private final List<AiProvider> providers;
    private final AiProperties properties;
    private final ProjectRepository projectRepository;
    private final ScriptRepository scriptRepository;
    private final ScriptPromptBuilder promptBuilder;

    public ScriptAiService(
            List<AiProvider> providers,
            AiProperties properties,
            ProjectRepository projectRepository,
            ScriptRepository scriptRepository,
            ScriptPromptBuilder promptBuilder
    ) {
        this.providers = providers;
        this.properties = properties;
        this.projectRepository = projectRepository;
        this.scriptRepository = scriptRepository;
        this.promptBuilder = promptBuilder;
    }

    public AiStatusResponse getStatus() {
        AiProvider provider = resolveActiveProvider();
        boolean configured = provider != null && provider.isConfigured();
        return new AiStatusResponse(
                configured,
                configured ? provider.providerDisplayName() : null,
                configured ? provider.modelName() : null
        );
    }

    public ScriptAiAssistResponse generateSectionPreview(Long projectId, ScriptAiAssistRequest request) {
        AiSection section = request.section();
        AiAction action = request.action();

        if (!section.supports(action)) {
            throw new AiServiceException(
                    HttpStatus.BAD_REQUEST,
                    "Unsupported AI Action",
                    action.getLabel() + " is not supported for the " + section.getDisplayName() + " section."
            );
        }

        if (action.requiresExistingContent()
                && (request.currentContent() == null || request.currentContent().isBlank())) {
            throw new AiServiceException(
                    HttpStatus.BAD_REQUEST,
                    "Content Required",
                    "Enter text in the " + section.getDisplayName() + " section before using " + action.getLabel() + "."
            );
        }

        // Keep database transaction brief so DB connections are never held open during LLM HTTP calls
        Project project = loadValidatedProject(projectId, request.scriptId());

        AiProvider provider = resolveActiveProvider();
        if (provider == null) {
            throw new AiServiceException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "AI Provider Not Found",
                    "Configured AI provider '" + properties.getProvider() + "' is not registered."
            );
        }

        AiGenerationCommand command = promptBuilder.build(
                project,
                section,
                action,
                request.currentContent(),
                request.context(),
                request.customInstruction()
        );

        AiGenerationResult result = provider.generate(command);
        String cleanedText = normalizeOutput(section, result.text());

        return new ScriptAiAssistResponse(
                projectId,
                request.scriptId(),
                section,
                action,
                cleanedText,
                result.provider(),
                result.model(),
                result.generatedAt()
        );
    }

    private Project loadValidatedProject(Long projectId, Long scriptId) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found with id: " + projectId));

        if (scriptId != null && scriptRepository.findByIdAndProjectId(scriptId, projectId).isEmpty()) {
            throw new ResourceNotFoundException(
                    "Script " + scriptId + " not found for project " + projectId
            );
        }

        return project;
    }

    private AiProvider resolveActiveProvider() {
        String configuredId = properties.getProvider();
        return providers.stream()
                .filter(p -> p.providerId().equalsIgnoreCase(configuredId))
                .findFirst()
                .orElse(providers.isEmpty() ? null : providers.getFirst());
    }

    private String normalizeOutput(AiSection section, String rawText) {
        String cleaned = rawText == null ? "" : rawText.trim();
        if (section == AiSection.TITLE) {
            if ((cleaned.startsWith("\"") && cleaned.endsWith("\""))
                    || (cleaned.startsWith("'") && cleaned.endsWith("'"))) {
                cleaned = cleaned.substring(1, cleaned.length() - 1).trim();
            }
            if (cleaned.length() > section.getMaxLength()) {
                cleaned = cleaned.substring(0, section.getMaxLength()).trim();
            }
        } else if (cleaned.length() > section.getMaxLength()) {
            cleaned = cleaned.substring(0, section.getMaxLength()).trim();
        }
        return cleaned;
    }
}
