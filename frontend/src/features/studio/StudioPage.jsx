import { useSearchParams } from 'react-router-dom'
import { Clapperboard } from 'lucide-react'
import PlaceholderPage from '../../components/PlaceholderPage'
import StatusBadge from '../../components/StatusBadge'
import { PRODUCTION_PIPELINE_STAGES } from '../../data/demoDashboardData'

export default function StudioPage() {
  const [searchParams] = useSearchParams()
  const activeStage = searchParams.get('stage')
  const activeProject = searchParams.get('project')

  return (
    <PlaceholderPage
      title="AI Video Studio"
      description="Production workspace for managing the end-to-end CreatorOS video pipeline — from idea validation and research through scripting, visual direction, SEO, and publishing."
      badgeLabel="Studio Placeholder"
      badgeStatus="disconnected"
      icon={Clapperboard}
      noticeTitle="Interactive studio workflows are deferred to upcoming milestones"
      noticeDescription="No AI script generators, media pipelines, or database persistence are connected yet. Below is the planned 10-stage production blueprint."
      action={{ label: 'Back to Overview', to: '/' }}
    >
      {(activeStage || activeProject) && (
        <section className="surface-card card-elevation flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-500/25 px-5 py-3.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status="demo" label="Navigation Context" />
            <span className="text-zinc-700 dark:text-zinc-300">
              {activeProject
                ? `Selected preview project: ${activeProject}`
                : 'Quick action entry'}
              {activeStage ? ` • Focused stage: ${activeStage}` : ''}
            </span>
          </div>
          <span className="text-zinc-500 dark:text-zinc-400">
            Interactive editor coming in a later milestone
          </span>
        </section>
      )}

      <section className="surface-card card-elevation rounded-xl border border-hairline p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">
              End-to-End Video Production Pipeline
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Planned CreatorOS stage progression across every video project
            </p>
          </div>
          <StatusBadge status="Idea" label="10 Stages Planned" />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {PRODUCTION_PIPELINE_STAGES.map((stage, index) => {
            const isHighlighted = activeStage === stage.key
            return (
              <div
                key={stage.key}
                className={`rounded-lg border p-3.5 transition-colors ${
                  isHighlighted
                    ? 'border-indigo-500/50 bg-indigo-500/8 dark:border-indigo-400/50'
                    : 'border-hairline surface-subtle'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-medium text-zinc-400 dark:text-zinc-500">
                  <span className="tabular-nums">
                    Stage {String(index + 1).padStart(2, '0')}
                  </span>
                  {isHighlighted && (
                    <span className="text-indigo-600 dark:text-indigo-400">
                      Focused
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {stage.label}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {stage.summary}
                </p>
              </div>
            )
          })}
        </div>
      </section>
    </PlaceholderPage>
  )
}
