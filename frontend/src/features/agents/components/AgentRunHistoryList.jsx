import { Clock, FileCheck2, RefreshCw } from 'lucide-react'
import EmptyState from '../../../components/EmptyState'
import StatusBadge from '../../../components/StatusBadge'
import { formatServerTimestamp } from '../../../constants/pipelineStages'

function resolveWorkflowLabel(workflowMode, workflows = []) {
  const matched = workflows.find((wf) => wf.mode === workflowMode)
  if (matched?.label) return matched.label
  return workflowMode ? workflowMode.replaceAll('_', ' ') : 'Pipeline Run'
}

export default function AgentRunHistoryList({
  runs = [],
  workflows = [],
  loading = false,
  error = null,
  activeRunId,
  onSelectRun,
  onRetry,
}) {
  return (
    <section
      aria-label="Project Agent Execution History"
      className="surface-card card-elevation flex flex-col rounded-xl border border-hairline"
    >
      <div className="flex items-center justify-between border-b border-hairline px-4 py-3.5">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-100">
            Execution History
          </h2>
          <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
            Saved orchestration runs for this project
          </p>
        </div>

        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1 rounded-md border border-hairline surface-subtle px-2 py-1 text-[11px] font-medium text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
        >
          <RefreshCw className="h-3 w-3" aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      <div className="p-3">
        {loading && runs.length === 0 ? (
          <div className="space-y-2.5">
            {[0, 1].map((item) => (
              <div
                key={item}
                className="h-20 animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-900"
              />
            ))}
          </div>
        ) : error ? (
          <EmptyState
            title="Unable to load run history"
            description={error}
            onAction={onRetry}
            actionLabel="Retry"
          />
        ) : runs.length === 0 ? (
          <EmptyState
            title="No agent runs yet"
            description="Launch a workflow above to inspect live multi-agent orchestration progress and outputs."
          />
        ) : (
          <div className="space-y-2">
            {runs.map((run) => {
              const selected = Number(run.id) === Number(activeRunId)
              return (
                <button
                  key={run.id}
                  type="button"
                  onClick={() => onSelectRun(run.id)}
                  className={`w-full rounded-xl border p-3 text-left transition-all focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none ${
                    selected
                      ? 'border-indigo-500 bg-indigo-500/[0.08] dark:border-indigo-400/70'
                      : 'border-hairline surface-subtle hover:border-zinc-300 dark:hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      #{run.id} • {resolveWorkflowLabel(run.workflowMode, workflows)}
                    </span>
                    <StatusBadge status={run.status} />
                  </div>

                  <p className="mt-1.5 line-clamp-2 text-xs font-medium text-zinc-900 dark:text-zinc-100">
                    {run.goalPreview}
                  </p>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      <span>{formatServerTimestamp(run.createdAt)}</span>
                    </span>

                    {run.appliedScriptId && (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                        <FileCheck2 className="h-3 w-3" aria-hidden="true" />
                        <span>Script #{run.appliedScriptId}</span>
                      </span>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
