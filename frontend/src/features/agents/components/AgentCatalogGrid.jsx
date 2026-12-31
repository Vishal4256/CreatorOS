import { Bot, CheckCircle2, Clock3, Lock, Sparkles } from 'lucide-react'
import StatusBadge from '../../../components/StatusBadge'

const PHASE_LABELS = {
  PHASE_4A: 'Phase 4A Core',
  PHASE_4B: 'Phase 4B Specialist',
  MILESTONE_6: 'Milestone 6 Gated',
}

export default function AgentCatalogGrid({ catalog, activeRun }) {
  const agents = catalog?.agents ?? []
  const stepsByRole = new Map(
    (activeRun?.steps ?? []).map((step) => [step.agentRole, step]),
  )

  return (
    <section
      aria-label="CreatorOS AI Agent Catalog"
      className="surface-card card-elevation rounded-xl border border-hairline p-5"
    >
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-indigo-500" aria-hidden="true" />
            <h2 className="text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-100">
              Specialized Agent Registry
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            Eight active agents across core writing and packaging (Manager, Research,
            Idea, Script, Hook, Title, SEO, Thumbnail). Analytics remains honestly
            gated until YouTube integration.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <StatusBadge
            status={catalog?.executionAvailable ? 'READY' : 'UNCONFIGURED'}
            label={
              catalog?.executionAvailable
                ? `${catalog.provider} (${catalog.model})`
                : 'GEMINI_API_KEY Not Configured'
            }
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {agents.map((agent) => {
          const activeStep = stepsByRole.get(agent.role)
          const badgeStatus = activeStep?.status ?? agent.availability
          const isOperational =
            agent.availability === 'READY' || agent.availability === 'UNCONFIGURED'

          return (
            <article
              key={agent.role}
              className={`rounded-xl border border-hairline p-3.5 transition-colors ${
                isOperational
                  ? 'surface-subtle'
                  : 'bg-zinc-50/50 opacity-80 dark:bg-zinc-900/40'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    {PHASE_LABELS[agent.phase] ?? agent.phase}
                  </p>
                  <h3 className="mt-0.5 truncate text-sm font-semibold text-zinc-950 dark:text-zinc-100">
                    {agent.displayName}
                  </h3>
                </div>
                <StatusBadge status={badgeStatus} />
              </div>

              <p className="mt-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                {agent.description}
              </p>

              <div className="mt-3 flex items-center justify-between border-t border-hairline pt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                <span>{agent.specialty}</span>
                {agent.availability === 'READY' ? (
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    <span>Active</span>
                  </span>
                ) : agent.availability === 'UNCONFIGURED' ? (
                  <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                    <Clock3 className="h-3 w-3" aria-hidden="true" />
                    <span>Needs API key</span>
                  </span>
                ) : agent.availability === 'REQUIRES_YOUTUBE_ANALYTICS' ? (
                  <span className="inline-flex items-center gap-1">
                    <Lock className="h-3 w-3" aria-hidden="true" />
                    <span>YouTube gated</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    <span>Specialist</span>
                  </span>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
