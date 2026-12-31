package com.creatoros.ai;

import com.creatoros.ai.ScriptAiDtos.AiStatusResponse;
import com.creatoros.ai.ScriptAiDtos.ScriptAiAssistRequest;
import com.creatoros.ai.ScriptAiDtos.ScriptAiAssistResponse;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ScriptAiController {

    private final ScriptAiService scriptAiService;

    public ScriptAiController(ScriptAiService scriptAiService) {
        this.scriptAiService = scriptAiService;
    }

    @GetMapping("/api/ai/status")
    public AiStatusResponse getAiStatus() {
        return scriptAiService.getStatus();
    }

    @PostMapping("/api/projects/{projectId}/scripts/ai-assist")
    public ScriptAiAssistResponse generateSectionPreview(
            @PathVariable Long projectId,
            @Valid @RequestBody ScriptAiAssistRequest request
    ) {
        return scriptAiService.generateSectionPreview(projectId, request);
    }
}
