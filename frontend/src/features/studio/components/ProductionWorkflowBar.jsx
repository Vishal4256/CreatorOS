import { AlertCircle, Check } from 'lucide-react'
import {
  PROJECT_STATUS_OPTIONS,
  getProjectStageIndex,
} from '../../../constants/pipelineStages'

export default function ProductionWorkflowBar({
  status,
  saving = false,
  error = null,
  onSelectStage,
}) {
  const currentIndex = getProjectStageIndex(status)
  const totalStages = PROJECT_STATUS_OPTIONS.length
  const currentStage = PROJECT_STATUS_OPTIONS[currentIndex]

  return (
    <section
      aria-label="Production workflow"
      className="surface-card card-elevation rounded-xl border border-hairline p-5"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-100">
            Production Workflow
          </h3>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            {saving
              ? 'Saving stage transition...'
              : `Stage ${currentIndex + 1} of ${totalStages}: ${currentStage.label} — click any stage to update project status.`}
          </p>
        </div>

        <span className="rounded-md border border-hairline surface-subtle px-2.5 py-1 text-xs font-medium tabular-nums text-zinc-600 dark:text-zinc-300">
          Stage {currentIndex + 1} / {totalStages}
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-3 flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/[0.06] px-3 py-2 text-xs text-red-700 dark:text-red-300"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 xl:grid-cols-10">
        {PROJECT_STATUS_OPTIONS.map((stage, index) => {
          const isCurrent = stage.value === status
          const isCompleted = index < currentIndex

          return (
            <button
              key={stage.value}
              type="button"
              disabled={saving}
              onClick={() => onSelectStage(stage.value)}
              aria-current={isCurrent ? 'step' : undefined}
              title={stage.summary}
              className={`group flex flex-col items-start rounded-lg border px-2.5 py-2 text-left transition-all focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none disabled:opacity-60 ${
                isCurrent
                  ? 'border-indigo-500 bg-indigo-500/12 text-indigo-700 ring-1 ring-indigo-500/25 dark:border-indigo-400 dark:text-indigo-200'
                  : isCompleted
                    ? 'border-emerald-500/30 bg-emerald-500/[0.06] text-emerald-700 hover:border-emerald-500/50 dark:text-emerald-300'
                    : 'border-hairline surface-subtle text-zinc-600 hover:border-zinc-300 hover:text-zinc-950 dark:text-zinc-400 dark:hover:border-white/[0.15] dark:hover:text-zinc-100'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-1 text-[10px] font-medium tabular-nums">
                <span>{String(index + 1).padStart(2, '0')}</span>
                {isCompleted && (
                  <Check className="h-3 w-3 shrink-0 text-emerald-500" aria-hidden="true" />
                )}
              </div>
              <span className="mt-1 truncate text-xs font-semibold">
                {stage.shortLabel}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
