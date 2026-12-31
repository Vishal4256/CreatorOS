import { AlertCircle, Loader2, Radio, Square, Timer } from 'lucide-react'
import StatusBadge from '../../../components/StatusBadge'
import { formatServerTimestamp } from '../../../constants/pipelineStages'

function formatDuration(durationMs) {
  if (durationMs == null) return null
  if (durationMs < 1000) return `${durationMs}ms`
  return `${(durationMs / 1000).toFixed(1)}s`
}

function resolveWorkflowLabel(workflowMode, workflows = []) {
  const matched = workflows.find((wf) => wf.mode === workflowMode)
  if (matched?.label) return matched.label
  return workflowMode ? workflowMode.replaceAll('_', ' ') : 'Pipeline Execution'
}

export default function AgentRunTimeline({
  run,
  workflows = [],
  loading = false,
  error = null,
  streamStatus = 'idle',
  cancelling = false,
  cancelError = null,
  onCancel,
}) {
  if (loading && !run) {
    return (
      <section className="surface-card card-elevation rounded-xl border border-hairline p-5">
        <div className="h-44 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-900" />
      </section>
    )
  }

  if (error) {
    return (
      <section className="surface-card card-elevation rounded-xl border border-rose-500/30 p-5 text-xs text-rose-700 dark:text-rose-300">
        {error}
      </section>
    )
  }

  if (!run) {
    return null
  }

  const isActive = run.status === 'PENDING' || run.status === 'RUNNING'
  const managerPlan = run.managerPlan
  const steps = run.steps ?? []
  const totalSteps = steps.length
  const completedStepsCount = steps.filter(
    (step) => step.status === 'COMPLETED',
  ).length
  const runningStep = steps.find((step) => step.status === 'RUNNING')
  const workflowLabel = resolveWorkflowLabel(run.workflowMode, workflows)

  return (
    <section
      aria-label="Live Agent Pipeline Timeline"
      className="surface-card card-elevation rounded-xl border border-hairline p-5"
    >
      <div className="flex flex-col gap-3 border-b border-hairline pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">
              Run #{run.id} — {workflowLabel}
            </h2>
            <StatusBadge status={run.status} />
            {isActive && (
              <span className="inline-flex items-center gap-1 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
                <Radio className="h-3 w-3 animate-pulse" aria-hidden="true" />
                <span>
                  {streamStatus === 'fallback' ? 'Polling DB Sync' : 'Live Stream'}
                </span>
              </span>
            )}
          </div>

          <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
            {run.goal}
          </p>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-zinc-500 dark:text-zinc-400">
            {totalSteps > 0 && (
              <span className="font-medium text-zinc-700 dark:text-zinc-300">
                {runningStep
                  ? `Current Agent: Step ${runningStep.stepOrder} of ${totalSteps} (${runningStep.agentName})`
                  : isActive
                    ? `Queued: ${completedStepsCount} of ${totalSteps} steps finished`
                    : `Steps: ${completedStepsCount} of ${totalSteps} completed`}
              </span>
            )}
            <span>Created: {formatServerTimestamp(run.createdAt)}</span>
            {run.startedAt && (
              <span>Started: {formatServerTimestamp(run.startedAt)}</span>
            )}
            {run.completedAt && (
              <span>Completed: {formatServerTimestamp(run.completedAt)}</span>
            )}
            {run.targetScriptId && (
              <span>Reference Script #{run.targetScriptId}</span>
            )}
          </div>
        </div>

        {isActive && (
          <button
            type="button"
            disabled={cancelling || run.cancelRequested}
            onClick={onCancel}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50 dark:text-rose-300"
          >
            {cancelling ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Square className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {run.cancelRequested ? 'Cancelling...' : 'Cancel Run'}
            </span>
          </button>
        )}
      </div>

      {(cancelError || run.errorMessage) && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/[0.06] px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{cancelError ?? run.errorMessage}</span>
        </div>
      )}

      {managerPlan && (
        <div className="mt-4 rounded-xl border border-hairline surface-subtle p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            AI Manager Plan
          </p>
          <p className="mt-1 text-xs font-medium text-zinc-900 dark:text-zinc-100">
            {managerPlan.interpretedGoal}
          </p>
          <div className="mt-2 grid grid-cols-1 gap-2 text-xs text-zinc-600 sm:grid-cols-2 dark:text-zinc-400">
            <p>
              <strong className="text-zinc-800 dark:text-zinc-200">Audience: </strong>
              {managerPlan.targetAudience}
            </p>
            <p>
              <strong className="text-zinc-800 dark:text-zinc-200">Direction: </strong>
              {managerPlan.creativeDirection}
            </p>
          </div>
        </div>
      )}

      <div className="mt-4 space-y-2.5">
        {steps.map((step) => {
          const duration = formatDuration(step.durationMs)
          return (
            <div
              key={step.id}
              className="rounded-xl border border-hairline surface-subtle p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-hairline text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
                    {step.stepOrder}
                  </span>
                  <span className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                    {step.agentName}
                  </span>
                  {step.status === 'RUNNING' && (
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin text-indigo-500"
                      aria-hidden="true"
                    />
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {duration && (
                    <span className="inline-flex items-center gap-1 text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                      <Timer className="h-3 w-3" aria-hidden="true" />
                      <span>{duration}</span>
                    </span>
                  )}
                  <StatusBadge status={step.status} />
                </div>
              </div>

              {step.inputSummary && (
                <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                  {step.inputSummary}
                </p>
              )}

              {step.outputPreview && (
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-700 dark:text-zinc-200">
                  {step.outputPreview}
                </p>
              )}

              {step.errorMessage && (
                <p className="mt-2 rounded-md border border-rose-500/25 bg-rose-500/5 px-2.5 py-1.5 text-xs text-rose-700 dark:text-rose-300">
                  {step.errorMessage}
                </p>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
