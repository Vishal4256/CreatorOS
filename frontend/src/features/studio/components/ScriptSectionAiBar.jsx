import { Loader2, Sparkles } from 'lucide-react'
import { SECTION_AI_CONFIG } from '../constants/scriptAiActions'

export default function ScriptSectionAiBar({
  fieldKey,
  sectionLabel,
  currentValue,
  loadingAction,
  aiAvailable,
  onTriggerAction,
}) {
  const config = SECTION_AI_CONFIG[fieldKey]
  if (!config) return null

  const isBusy = Boolean(loadingAction)
  const hasText = Boolean(currentValue && currentValue.trim().length > 0)

  return (
    <div
      role="group"
      aria-label={`${sectionLabel} AI actions`}
      className="flex flex-wrap items-center gap-1.5"
    >
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
        <Sparkles className="h-3 w-3" aria-hidden="true" />
        <span className="hidden sm:inline">AI</span>
      </span>

      {config.actions.map((action) => {
        const isActionLoading = loadingAction === action.value
        const needsText = action.requiresContent && !hasText
        const disabled = isBusy || needsText

        const title = needsText
          ? `Add text to ${sectionLabel} first before using ${action.label}`
          : !aiAvailable
            ? `${action.description} (requires backend GEMINI_API_KEY)`
            : action.description

        return (
          <button
            key={action.value}
            type="button"
            disabled={disabled}
            title={title}
            onClick={() => onTriggerAction(fieldKey, action)}
            className="inline-flex items-center gap-1 rounded-md border border-hairline surface-subtle px-2 py-1 text-[11px] font-medium text-zinc-700 transition-colors hover:border-indigo-500/40 hover:text-indigo-600 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-45 dark:text-zinc-300 dark:hover:border-indigo-400/40 dark:hover:text-indigo-300"
          >
            {isActionLoading && (
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            )}
            <span>{isActionLoading ? `${action.label}...` : action.label}</span>
          </button>
        )
      })}
    </div>
  )
}
