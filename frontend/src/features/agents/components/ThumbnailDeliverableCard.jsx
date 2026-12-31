import { useEffect, useRef, useState } from 'react'
import { Check, Copy, Image, Info, Sparkles } from 'lucide-react'
import StatusBadge from '../../../components/StatusBadge'

export default function ThumbnailDeliverableCard({
  thumbnailOutput,
  runCompleted = false,
  selectedThumbnailIndex = null,
  onSelectThumbnail,
}) {
  const [copiedIndex, setCopiedIndex] = useState(null)
  const copyTimerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  if (!thumbnailOutput) return null

  const concepts = thumbnailOutput.concepts ?? []

  function toggleConcept(idx) {
    if (!onSelectThumbnail || !runCompleted) return
    onSelectThumbnail(selectedThumbnailIndex === idx ? null : idx)
  }

  async function handleCopyPrompt(idx, promptText) {
    if (!promptText || !navigator?.clipboard?.writeText) return
    try {
      await navigator.clipboard.writeText(promptText)
      setCopiedIndex(idx)
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current)
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedIndex(null)
      }, 2000)
    } catch {
      // Clipboard write unavailable; ignore cleanly
    }
  }

  return (
    <article
      aria-label="Thumbnail Agent Deliverables"
      className="surface-card card-elevation rounded-xl border border-hairline p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
        <div className="flex items-center gap-2">
          <Image className="h-4 w-4 text-fuchsia-500" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">
            Thumbnail Concepts & Prompts ({concepts.length})
          </h3>
        </div>
        <StatusBadge status="COMPLETED" label="Prompts Only" />
      </div>

      <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-sky-500/30 bg-sky-500/[0.06] px-3.5 py-2.5 text-xs text-sky-900 dark:text-sky-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div>
          <span className="font-semibold">
            Prompt & Creative Direction Only — No Image Generated:{' '}
          </span>
          <span>
            This agent creates visual composition briefs and ready-to-copy prompts
            for external image generation tools rather than rendered image files.
          </span>
        </div>
      </div>

      {thumbnailOutput.designNotes && (
        <p className="mt-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
          <strong className="text-zinc-900 dark:text-zinc-100">
            Art Direction Notes:{' '}
          </strong>
          {thumbnailOutput.designNotes}
        </p>
      )}

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {concepts.map((concept, idx) => {
          const isRecommended = idx === thumbnailOutput.recommendedIndex
          const isSelected = selectedThumbnailIndex === idx
          const isCopied = copiedIndex === idx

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
                    Concept #{idx + 1}
                  </span>

                  {isRecommended && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      <span>Recommended</span>
                    </span>
                  )}
                </div>

                <h4 className="mt-1 text-sm font-semibold text-zinc-950 dark:text-zinc-100">
                  {concept.conceptName}
                </h4>

                <div className="mt-2.5 rounded-lg border border-hairline bg-zinc-950 px-3 py-2 text-center dark:bg-black/60">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    Overlay Text Suggestion
                  </p>
                  <p className="mt-0.5 text-sm font-bold tracking-tight text-white">
                    {concept.overlayText}
                  </p>
                </div>

                <dl className="mt-3 space-y-2 text-xs text-zinc-600 dark:text-zinc-300">
                  <div>
                    <dt className="font-semibold text-zinc-800 dark:text-zinc-200">
                      Visual Composition
                    </dt>
                    <dd className="mt-0.5 leading-relaxed">
                      {concept.visualComposition}
                    </dd>
                  </div>

                  <div>
                    <dt className="font-semibold text-zinc-800 dark:text-zinc-200">
                      Color & Typography Direction
                    </dt>
                    <dd className="mt-0.5 leading-relaxed">
                      {concept.colorAndTypographyDirection}
                    </dd>
                  </div>

                  <div>
                    <dt className="font-semibold text-zinc-800 dark:text-zinc-200">
                      Attention Rationale
                    </dt>
                    <dd className="mt-0.5 leading-relaxed">
                      {concept.attentionRationale}
                    </dd>
                  </div>
                </dl>

                <div className="mt-3 rounded-lg border border-hairline surface-card p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      Image Generation Prompt
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyPrompt(idx, concept.imageGenerationPrompt)
                      }
                      className="inline-flex items-center gap-1 rounded-md border border-hairline surface-subtle px-2 py-1 text-[11px] font-medium text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
                    >
                      {isCopied ? (
                        <Check
                          className="h-3 w-3 text-emerald-500"
                          aria-hidden="true"
                        />
                      ) : (
                        <Copy className="h-3 w-3" aria-hidden="true" />
                      )}
                      <span>{isCopied ? 'Copied' : 'Copy Prompt'}</span>
                    </button>
                  </div>
                  <p className="mt-1.5 font-mono text-[11px] leading-relaxed text-zinc-700 dark:text-zinc-300">
                    {concept.imageGenerationPrompt}
                  </p>
                </div>
              </div>

              {runCompleted && onSelectThumbnail && (
                <div className="mt-3 border-t border-hairline pt-2.5">
                  <button
                    type="button"
                    onClick={() => toggleConcept(idx)}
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
                        : 'Select Concept'}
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
