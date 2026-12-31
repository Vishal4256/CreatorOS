import { Check, Sparkles, Wand2, Zap } from 'lucide-react'
import StatusBadge from '../../../components/StatusBadge'

const HOOK_STYLE_LABELS = {
  CONTRARIAN: 'Contrarian',
  CURIOSITY_GAP: 'Curiosity Gap',
  PROBLEM_STAKES: 'Problem & Stakes',
  STORY_OPENER: 'Story Opener',
  RESULT_FIRST: 'Result First',
}

function formatHookStyle(style) {
  if (!style) return 'Custom Style'
  return HOOK_STYLE_LABELS[style] ?? style.replaceAll('_', ' ')
}

export default function HookDeliverableCard({
  hookOutput,
  runCompleted = false,
  hookSelection = { type: 'none', index: null },
  onSelectHook,
}) {
  if (!hookOutput) return null

  const variations = hookOutput.variations ?? []
  const hasImprovedHook = Boolean(hookOutput.existingHookImproved?.trim())
  const isImprovedSelected = hookSelection?.type === 'improved'

  function toggleImproved() {
    if (!onSelectHook || !runCompleted) return
    onSelectHook(
      isImprovedSelected
        ? { type: 'none', index: null }
        : { type: 'improved', index: null },
    )
  }

  function toggleVariation(idx) {
    if (!onSelectHook || !runCompleted) return
    const isSelected =
      hookSelection?.type === 'variation' && hookSelection?.index === idx
    onSelectHook(
      isSelected
        ? { type: 'none', index: null }
        : { type: 'variation', index: idx },
    )
  }

  return (
    <article
      aria-label="Hook Agent Deliverables"
      className="surface-card card-elevation rounded-xl border border-hairline p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4 text-amber-500" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">
            Hook Agent Concepts ({variations.length}
            {hasImprovedHook ? ' + Improved Hook' : ''})
          </h3>
        </div>
        <StatusBadge status="COMPLETED" label="Persisted Artifact" />
      </div>

      {hookOutput.improvementNotes && (
        <p className="mt-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
          <strong className="text-zinc-900 dark:text-zinc-100">
            Hook Strategy Note:{' '}
          </strong>
          {hookOutput.improvementNotes}
        </p>
      )}

      {hasImprovedHook && (
        <div
          className={`mt-4 rounded-xl border p-4 transition-colors ${
            isImprovedSelected
              ? 'border-indigo-500 bg-indigo-500/[0.08] dark:border-indigo-400/70'
              : 'border-emerald-500/35 bg-emerald-500/[0.05]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Improved Version of Existing Hook</span>
            </span>

            {runCompleted && onSelectHook && (
              <button
                type="button"
                onClick={toggleImproved}
                aria-pressed={isImprovedSelected}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  isImprovedSelected
                    ? 'bg-indigo-600 text-white'
                    : 'border border-hairline surface-card text-zinc-700 hover:border-indigo-500/60 dark:text-zinc-200'
                }`}
              >
                {isImprovedSelected && (
                  <Check className="h-3 w-3" aria-hidden="true" />
                )}
                <span>
                  {isImprovedSelected
                    ? 'Selected for Package'
                    : 'Use Improved Hook'}
                </span>
              </button>
            )}
          </div>

          <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-zinc-900 dark:text-zinc-100">
            {hookOutput.existingHookImproved}
          </p>
        </div>
      )}

      <div className="mt-4 grid grid-cols-1 gap-3.5 lg:grid-cols-2">
        {variations.map((variation, idx) => {
          const isRecommended = idx === hookOutput.recommendedIndex
          const isSelected =
            hookSelection?.type === 'variation' && hookSelection?.index === idx

          return (
            <div
              key={idx}
              className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                isSelected
                  ? 'border-indigo-500 bg-indigo-500/[0.08] dark:border-indigo-400/70'
                  : isRecommended
                    ? 'border-emerald-500/40 bg-emerald-500/[0.05]'
                    : 'border-hairline surface-subtle'
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Hook #{idx + 1} • {formatHookStyle(variation.style)}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {isRecommended && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        <span>Recommended</span>
                      </span>
                    )}
                  </div>
                </div>

                <p className="mt-2 whitespace-pre-wrap text-xs font-medium leading-relaxed text-zinc-950 dark:text-zinc-100">
                  {variation.hookText}
                </p>

                {variation.openingVisualCue && (
                  <p className="mt-2.5 text-xs text-zinc-600 dark:text-zinc-300">
                    <strong className="text-zinc-800 dark:text-zinc-200">
                      Opening Visual Cue:{' '}
                    </strong>
                    {variation.openingVisualCue}
                  </p>
                )}

                {variation.retentionRationale && (
                  <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400">
                    <strong className="text-zinc-800 dark:text-zinc-200">
                      Retention Rationale:{' '}
                    </strong>
                    {variation.retentionRationale}
                  </p>
                )}
              </div>

              {runCompleted && onSelectHook && (
                <div className="mt-3 border-t border-hairline pt-2.5">
                  <button
                    type="button"
                    onClick={() => toggleVariation(idx)}
                    aria-pressed={isSelected}
                    className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      isSelected
                        ? 'bg-indigo-600 text-white'
                        : 'border border-hairline surface-card text-zinc-700 hover:border-indigo-500/60 hover:text-zinc-950 dark:text-zinc-200 dark:hover:text-white'
                    }`}
                  >
                    {isSelected && (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {isSelected
                        ? 'Selected for Video Package'
                        : 'Select Hook Option'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </article>
  )
}
