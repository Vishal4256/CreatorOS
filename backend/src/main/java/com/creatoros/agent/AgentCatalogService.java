package com.creatoros.agent;

import com.creatoros.agent.AgentRunDtos.AgentCatalogItem;
import com.creatoros.agent.AgentRunDtos.AgentCatalogResponse;
import com.creatoros.agent.AgentRunDtos.AgentWorkflowOption;
import com.creatoros.ai.AiProperties;
import com.creatoros.ai.AiProvider;
import java.util.Arrays;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Service;

/**
 * Exposes honest operational availability of all registered CreatorOS AI agent roles
 * and enabled coordination workflows.
 */
@Service
public class AgentCatalogService {

    private final List<AiProvider> providers;
    private final AiProperties aiProperties;
    private final Set<AgentRole> registeredRoles;

    public AgentCatalogService(
            List<AiProvider> providers,
            AiProperties aiProperties,
            List<SpecializedAgent> specializedAgents
    ) {
        this.providers = providers;
        this.aiProperties = aiProperties;
        EnumSet<AgentRole> roles = EnumSet.noneOf(AgentRole.class);
        if (specializedAgents != null) {
            for (SpecializedAgent agent : specializedAgents) {
                roles.add(agent.role());
            }
        }
        this.registeredRoles = Set.copyOf(roles);
    }

    public AiProvider resolveActiveProvider() {
        String configuredId = aiProperties.getProvider();
        return providers.stream()
                .filter(p -> p.providerId().equalsIgnoreCase(configuredId))
                .findFirst()
                .orElse(providers.isEmpty() ? null : providers.getFirst());
    }

    public boolean isExecutionAvailable() {
        AiProvider provider = resolveActiveProvider();
        return provider != null && provider.isConfigured();
    }

    public AgentCatalogResponse getCatalog() {
        AiProvider provider = resolveActiveProvider();
        boolean configured = provider != null && provider.isConfigured();
        String providerName = configured ? provider.providerDisplayName() : null;
        String modelName = configured ? provider.modelName() : null;

        List<AgentCatalogItem> agents = Arrays.stream(AgentRole.values())
                .map(role -> {
                    AgentAvailability availability = resolveAvailability(role, configured);
                    boolean activeModelVisible = configured && availability == AgentAvailability.READY;
                    return new AgentCatalogItem(
                            role,
                            role.getDisplayName(),
                            role.getSpecialty(),
                            role.getDescription(),
                            role.getPhase(),
                            availability,
                            activeModelVisible ? modelName : null
                    );
                })
                .toList();

        List<AgentWorkflowOption> workflows = Arrays.stream(AgentWorkflowMode.values())
                .filter(AgentWorkflowMode::isEnabledInCurrentPhase)
                .map(mode -> new AgentWorkflowOption(
                        mode,
                        mode.getLabel(),
                        mode.getDescription(),
                        mode.getAllowedSpecialists()
                ))
                .toList();

        return new AgentCatalogResponse(configured, providerName, modelName, agents, workflows);
    }

    private AgentAvailability resolveAvailability(AgentRole role, boolean providerConfigured) {
        if (role == AgentRole.ANALYTICS) {
            return AgentAvailability.REQUIRES_YOUTUBE_ANALYTICS;
        }
        if (!role.isImplemented() || !registeredRoles.contains(role)) {
            return AgentAvailability.PLANNED_PHASE_4B;
        }
        return providerConfigured ? AgentAvailability.READY : AgentAvailability.UNCONFIGURED;
    }
}
