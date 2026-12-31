package com.creatoros.agent;

import com.creatoros.agent.AgentRunDtos.AgentRunResponse;
import java.io.IOException;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/**
 * Broadcasts live persisted {@link AgentRunResponse} snapshots over Server-Sent Events (SSE)
 * while treating the H2 database as the source of truth.
 */
@Service
public class AgentEventStreamService {

    private static final long SSE_TIMEOUT_MS = 180_000L;
    private final ConcurrentHashMap<Long, List<SseEmitter>> emittersByRunId = new ConcurrentHashMap<>();

    public SseEmitter subscribe(Long runId, AgentRunResponse currentSnapshot) {
        SseEmitter emitter = new SseEmitter(SSE_TIMEOUT_MS);
        emittersByRunId.computeIfAbsent(runId, id -> new CopyOnWriteArrayList<>()).add(emitter);

        emitter.onCompletion(() -> removeEmitter(runId, emitter));
        emitter.onTimeout(() -> removeEmitter(runId, emitter));
        emitter.onError(ex -> removeEmitter(runId, emitter));

        try {
            emitter.send(SseEmitter.event()
                    .name("snapshot")
                    .data(currentSnapshot));
            if (currentSnapshot.status().isTerminal()) {
                emitter.complete();
                removeEmitter(runId, emitter);
            }
        } catch (IOException | IllegalStateException ex) {
            removeEmitter(runId, emitter);
            emitter.completeWithError(ex);
        }

        return emitter;
    }

    public void publish(Long runId, String eventName, AgentRunResponse snapshot) {
        List<SseEmitter> emitters = emittersByRunId.get(runId);
        if (emitters == null || emitters.isEmpty()) {
            return;
        }

        boolean terminal = snapshot.status().isTerminal();
        for (SseEmitter emitter : emitters) {
            try {
                emitter.send(SseEmitter.event()
                        .name(eventName)
                        .data(snapshot));
                if (terminal) {
                    emitter.complete();
                    removeEmitter(runId, emitter);
                }
            } catch (IOException | IllegalStateException ex) {
                removeEmitter(runId, emitter);
            }
        }
    }

    private void removeEmitter(Long runId, SseEmitter emitter) {
        List<SseEmitter> emitters = emittersByRunId.get(runId);
        if (emitters == null) {
            return;
        }
        emitters.remove(emitter);
        if (emitters.isEmpty()) {
            emittersByRunId.remove(runId, emitters);
        }
    }
}
