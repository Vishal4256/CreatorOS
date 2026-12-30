package com.creatoros.script;

import com.creatoros.script.ScriptDtos.CreateScriptRequest;
import com.creatoros.script.ScriptDtos.ScriptResponse;
import com.creatoros.script.ScriptDtos.UpdateScriptRequest;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/api/projects/{projectId}/scripts")
public class ScriptController {

    private final ScriptService scriptService;

    public ScriptController(ScriptService scriptService) {
        this.scriptService = scriptService;
    }

    @GetMapping
    public List<ScriptResponse> listScripts(@PathVariable Long projectId) {
        return scriptService.listScripts(projectId);
    }

    @PostMapping
    public ResponseEntity<ScriptResponse> createScript(
            @PathVariable Long projectId,
            @Valid @RequestBody CreateScriptRequest request
    ) {
        ScriptResponse created = scriptService.createScript(projectId, request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{scriptId}")
                .buildAndExpand(created.id())
                .toUri();
        return ResponseEntity.created(location).body(created);
    }

    @GetMapping("/{scriptId}")
    public ScriptResponse getScript(
            @PathVariable Long projectId,
            @PathVariable Long scriptId
    ) {
        return scriptService.getScript(projectId, scriptId);
    }

    @PatchMapping("/{scriptId}")
    public ScriptResponse updateScript(
            @PathVariable Long projectId,
            @PathVariable Long scriptId,
            @Valid @RequestBody UpdateScriptRequest request
    ) {
        return scriptService.updateScript(projectId, scriptId, request);
    }

    @DeleteMapping("/{scriptId}")
    public ResponseEntity<Void> deleteScript(
            @PathVariable Long projectId,
            @PathVariable Long scriptId
    ) {
        scriptService.deleteScript(projectId, scriptId);
        return ResponseEntity.noContent().build();
    }
}
