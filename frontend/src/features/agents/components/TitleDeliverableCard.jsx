import { Check, Heading, Sparkles } from 'lucide-react'
import StatusBadge from '../../../components/StatusBadge'

const TITLE_APPROACH_LABELS = {
  CURIOSITY: 'Curiosity',
  CLEAR_OUTCOME: 'Clear Outcome',
  SEARCH_DISCOVERY: 'Search Discovery',
  CONTRARIAN: 'Contrarian',
  TUTORIAL_DIRECT: 'Tutorial Direct',
}

function formatTitleApproach(approach) {
  if (!approach) return 'General'
  return TITLE_APPROACH_LABELS[approach] ?? approach.replaceAll('_', ' ')
}

export default function TitleDeliverableCard({
  titleOutput,
  runCompleted = false,
  selectedTitleIndex = null,
  onSelectTitle,
}) {
  if (!titleOutput) return null

  const options = titleOutput.options ?? []

  function toggleTitle(idx) {
    if (!onSelectTitle || !runCompleted) return
    onSelectTitle(selectedTitleIndex === idx ? null : idx)
  }

  return (
    <article
      aria-label="Title Agent Deliverables"
      className="surface-card card-elevation rounded-xl border border-hairline p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
        <div className="flex items-center gap-2">
          <Heading className="h-4 w-4 text-indigo-500" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">
            Title Agent Options ({options.length})
          </h3>
        </div>
        <StatusBadge status="COMPLETED" label="Persisted Artifact" />
      </div>

      {titleOutput.selectionSummary && (
        <p className="mt-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
          <strong className="text-zinc-900 dark:text-zinc-100">
            Positioning Summary:{' '}
          </strong>
          {titleOutput.selectionSummary}
        </p>
      )}

      <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
        {options.map((option, idx) => {
          const isRecommended = idx === titleOutput.recommendedIndex
          const isSelected = selectedTitleIndex === idx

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
                    Option #{idx + 1} • {formatTitleApproach(option.approach)}
                  </span>

                  {isRecommended && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      <span>Recommended</span>
                    </span>
                  )}
                </div>

                <h4 className="mt-1.5 text-sm font-semibold leading-snug text-zinc-950 dark:text-zinc-100">
                  {option.title}
                </h4>

                {option.reasoning && (
                  <p className="mt-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                    {option.reasoning}
                  </p>
                )}
              </div>

              {runCompleted && onSelectTitle && (
                <div className="mt-3 border-t border-hairline pt-2.5">
                  <button
                    type="button"
                    onClick={() => toggleTitle(idx)}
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
                        : 'Select Title'}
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
