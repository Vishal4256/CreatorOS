import { FileText, Plus } from 'lucide-react'
import { formatServerTimestamp } from '../../../constants/pipelineStages'

export default function ScriptListPanel({
  scripts = [],
  activeScriptId,
  isCreatingNew,
  isDirty,
  onSelectScript,
  onNewScript,
}) {
  return (
    <aside
      aria-label="Project scripts"
      className="surface-card card-elevation flex flex-col rounded-xl border border-hairline"
    >
      <div className="flex items-center justify-between gap-2 border-b border-hairline px-4 py-3.5">
        <div>
          <h3 className="text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-100">
            Scripts
          </h3>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            {scripts.length === 0
              ? 'No saved scripts yet'
              : `${scripts.length} ${scripts.length === 1 ? 'script' : 'scripts'}`}
          </p>
        </div>

        <button
          type="button"
          onClick={onNewScript}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-500 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>New Script</span>
        </button>
      </div>

      <div className="space-y-1.5 p-2.5">
        {isCreatingNew && !activeScriptId && (
          <div className="rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-3 py-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-indigo-700 dark:text-indigo-200">
                Untitled Draft
              </span>
              <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700 dark:text-indigo-300">
                New
              </span>
            </div>
            <p className="mt-1 text-[11px] text-indigo-600/80 dark:text-indigo-300/80">
              Unsaved draft in editor
            </p>
          </div>
        )}

        {scripts.length === 0 && !isCreatingNew ? (
          <div className="rounded-lg border border-dashed border-zinc-300 surface-subtle p-4 text-center dark:border-zinc-700/80">
            <FileText
              className="mx-auto h-5 w-5 text-zinc-400 dark:text-zinc-500"
              aria-hidden="true"
            />
            <p className="mt-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
              No scripts saved
            </p>
            <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              Create your first structured script for this project.
            </p>
          </div>
        ) : (
          scripts.map((script) => {
            const isSelected = !isCreatingNew && script.id === activeScriptId
            return (
              <button
                key={script.id}
                type="button"
                onClick={() => onSelectScript(script.id)}
                className={`flex w-full flex-col rounded-lg border px-3 py-2.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none ${
                  isSelected
                    ? 'border-indigo-500/40 bg-indigo-500/10 text-zinc-950 dark:border-indigo-400/40 dark:text-zinc-50'
                    : 'border-transparent hover:border-hairline hover:bg-zinc-100/80 dark:hover:bg-white/[0.04]'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    {script.title}
                  </span>
                  {isSelected && isDirty && (
                    <span
                      title="Unsaved changes"
                      className="h-2 w-2 shrink-0 rounded-full bg-amber-500"
                    />
                  )}
                </div>
                <span className="mt-1 text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                  Updated {formatServerTimestamp(script.updatedAt)}
                </span>
              </button>
            )
          })
        )}
      </div>
    </aside>
  )
}
