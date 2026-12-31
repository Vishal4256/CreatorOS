import { Check, Sparkles, X } from 'lucide-react'

export default function ScriptAiPreviewCard({
  sectionLabel,
  preview,
  onAccept,
  onCancel,
}) {
  if (!preview) return null

  return (
    <div
      role="region"
      aria-label={`${sectionLabel} AI preview`}
      className="mt-2.5 rounded-xl border border-indigo-500/35 bg-indigo-500/[0.04] p-4 dark:bg-indigo-500/[0.07]"
    >
      <div className="flex flex-col gap-2.5 border-b border-indigo-500/20 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>AI Preview — {sectionLabel}</span>
          </span>
          <span className="rounded-md border border-indigo-500/25 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
            {preview.action}
          </span>
          {preview.model && (
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {preview.model}
            </span>
          )}
        </div>

        <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
          Not applied or saved until you click Accept
        </span>
      </div>

      <div className="mt-3 max-h-64 overflow-y-auto rounded-lg border border-hairline bg-white p-3.5 text-sm leading-relaxed whitespace-pre-wrap text-zinc-900 dark:bg-zinc-950/70 dark:text-zinc-100">
        {preview.generatedText}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 rounded-lg border border-hairline surface-subtle px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-200/70 focus-visible:ring-2 focus-visible:ring-zinc-500 focus-visible:outline-none dark:text-zinc-200 dark:hover:bg-white/[0.08]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Cancel</span>
        </button>
        <button
          type="button"
          onClick={onAccept}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-emerald-500 focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none"
        >
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Accept &amp; Apply</span>
        </button>
      </div>
    </div>
  )
}
