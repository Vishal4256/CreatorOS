import { useEffect, useRef, useState } from 'react'
import { Check, Copy, Globe, Hash, Info, Tag } from 'lucide-react'
import StatusBadge from '../../../components/StatusBadge'

function ChipGroup({ title, items = [], icon: IconComponent, prefix = '' }) {
  if (items.length === 0) return null

  return (
    <div className="rounded-lg border border-hairline surface-subtle p-3.5">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
        {IconComponent && <IconComponent className="h-3 w-3" aria-hidden="true" />}
        <span>{title}</span>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {items.map((item, idx) => (
          <span
            key={idx}
            className="rounded-md border border-hairline bg-white/80 px-2 py-0.5 text-xs text-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-200"
          >
            {prefix && !String(item).startsWith(prefix) ? `${prefix}${item}` : item}
          </span>
        ))}
      </div>
    </div>
  )
}

export default function SeoDeliverableCard({
  seoOutput,
  runCompleted = false,
  importSeo = false,
  onToggleImportSeo,
}) {
  const [copiedDesc, setCopiedDesc] = useState(false)
  const copyTimerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  if (!seoOutput) return null

  async function handleCopyDescription() {
    if (!seoOutput.description || !navigator?.clipboard?.writeText) return
    try {
      await navigator.clipboard.writeText(seoOutput.description)
      setCopiedDesc(true)
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current)
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedDesc(false)
      }, 2000)
    } catch {
      // Clipboard permissions may be blocked; ignore cleanly
    }
  }

  return (
    <article
      aria-label="SEO Agent Deliverables"
      className="surface-card card-elevation rounded-xl border border-hairline p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-sky-500" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">
            SEO & Metadata Package
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {runCompleted && onToggleImportSeo && (
            <button
              type="button"
              onClick={() => onToggleImportSeo(!importSeo)}
              aria-pressed={importSeo}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                importSeo
                  ? 'bg-indigo-600 text-white'
                  : 'border border-hairline surface-subtle text-zinc-700 hover:border-indigo-500/60 hover:text-zinc-950 dark:text-zinc-200 dark:hover:text-white'
              }`}
            >
              {importSeo && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
              <span>
                {importSeo ? 'SEO Included for Package' : 'Include SEO in Package'}
              </span>
            </button>
          )}
          <StatusBadge status="COMPLETED" label="Persisted Artifact" />
        </div>
      </div>

      <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/[0.06] px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div>
          <span className="font-semibold">
            No Live Keyword Volume or Ranking Data:{' '}
          </span>
          <span>
            {seoOutput.telemetryNotice ||
              'Search volume, competition scores, and ranking predictions are unavailable until YouTube Analytics or verified search telemetry is connected.'}
          </span>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-hairline surface-subtle p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            YouTube Video Description
          </p>
          <button
            type="button"
            onClick={handleCopyDescription}
            className="inline-flex items-center gap-1 rounded-md border border-hairline surface-card px-2 py-1 text-[11px] font-medium text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
          >
            {copiedDesc ? (
              <Check className="h-3 w-3 text-emerald-500" aria-hidden="true" />
            ) : (
              <Copy className="h-3 w-3" aria-hidden="true" />
            )}
            <span>{copiedDesc ? 'Copied' : 'Copy Description'}</span>
          </button>
        </div>
        <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-zinc-800 dark:text-zinc-200">
          {seoOutput.description}
        </p>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3.5 lg:grid-cols-3">
        <ChipGroup title="Keywords" items={seoOutput.keywords} icon={Globe} />
        <ChipGroup title="Tags" items={seoOutput.tags} icon={Tag} />
        <ChipGroup
          title="Hashtags"
          items={seoOutput.hashtags}
          icon={Hash}
          prefix="#"
        />
      </div>

      {(seoOutput.suggestedSectionTopics ?? []).length > 0 && (
        <div className="mt-4 rounded-lg border border-hairline surface-subtle p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Suggested Chapter / Section Topics
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-zinc-700 dark:text-zinc-300">
            {seoOutput.suggestedSectionTopics.map((topic, idx) => (
              <li key={idx}>{topic}</li>
            ))}
          </ul>
        </div>
      )}

      {seoOutput.metadataRationale && (
        <p className="mt-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
          <strong className="text-zinc-800 dark:text-zinc-200">
            Metadata Rationale:{' '}
          </strong>
          {seoOutput.metadataRationale}
        </p>
      )}
    </article>
  )
}
