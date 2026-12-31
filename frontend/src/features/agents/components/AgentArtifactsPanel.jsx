import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  FilePlus2,
  Layers,
  Lightbulb,
  Loader2,
  PackageCheck,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react'
import StatusBadge from '../../../components/StatusBadge'
import { formatServerTimestamp } from '../../../constants/pipelineStages'
import HookDeliverableCard from './HookDeliverableCard'
import SeoDeliverableCard from './SeoDeliverableCard'
import ThumbnailDeliverableCard from './ThumbnailDeliverableCard'
import TitleDeliverableCard from './TitleDeliverableCard'

function BulletListCard({ title, items = [] }) {
  return (
    <div className="rounded-lg border border-hairline surface-subtle p-3.5">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
        {title}
      </p>
      <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
        {items.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
    </div>
  )
}

function ResearchDeliverableCard({ research }) {
  if (!research) return null

  return (
    <article className="surface-card card-elevation rounded-xl border border-hairline p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
        <div className="flex items-center gap-2">
          <Search className="h-4 w-4 text-cyan-500" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">
            Research Agent Brief
          </h3>
        </div>
        <StatusBadge status="COMPLETED" label="Persisted Artifact" />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-hairline surface-subtle p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Target Audience
          </p>
          <p className="mt-1 text-xs leading-relaxed text-zinc-800 dark:text-zinc-200">
            {research.targetAudience}
          </p>
        </div>

        <div className="rounded-lg border border-hairline surface-subtle p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Core Problem Statement
          </p>
          <p className="mt-1 text-xs leading-relaxed text-zinc-800 dark:text-zinc-200">
            {research.coreProblemStatement}
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <BulletListCard
          title="Audience Questions"
          items={research.audienceQuestions}
        />
        <BulletListCard title="Content Angles" items={research.contentAngles} />
        <BulletListCard
          title="Key Talking Points"
          items={research.keyTalkingPoints}
        />
        <BulletListCard
          title="Common Misconceptions"
          items={research.commonMisconceptions}
        />
      </div>

      {(research.claimsToVerify ?? []).length > 0 && (
        <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/[0.06] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Claims to Verify Before Filming (AI Note)</span>
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-zinc-700 dark:text-zinc-300">
            {research.claimsToVerify.map((claim, idx) => (
              <li key={idx}>{claim}</li>
            ))}
          </ul>
        </div>
      )}
    </article>
  )
}

function IdeaDeliverableCard({ idea }) {
  if (!idea) return null
  const concepts = idea.concepts ?? []

  return (
    <article className="surface-card card-elevation rounded-xl border border-hairline p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
        <div className="flex items-center gap-2">
          <Lightbulb className="h-4 w-4 text-indigo-500" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">
            Idea Agent Concepts ({concepts.length})
          </h3>
        </div>
        <StatusBadge status="COMPLETED" label="Grounded in Research" />
      </div>

      <p className="mt-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
        <strong className="text-zinc-900 dark:text-zinc-100">
          Selection Rationale:{' '}
        </strong>
        {idea.selectionRationale}
      </p>

      <div className="mt-4 grid grid-cols-1 gap-3.5 lg:grid-cols-2">
        {concepts.map((concept, idx) => {
          const isRecommended = idx === idea.recommendedConceptIndex
          return (
            <div
              key={idx}
              className={`rounded-xl border p-4 ${
                isRecommended
                  ? 'border-emerald-500/40 bg-emerald-500/[0.05]'
                  : 'border-hairline surface-subtle'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Concept #{idx + 1} • {concept.formatFit}
                </span>
                {isRecommended && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    <span>Recommended</span>
                  </span>
                )}
              </div>

              <h4 className="mt-1.5 text-sm font-semibold text-zinc-950 dark:text-zinc-100">
                {concept.workingTitle}
              </h4>
              <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-300">
                <strong className="text-zinc-800 dark:text-zinc-200">
                  Promise:{' '}
                </strong>
                {concept.viewerPromise}
              </p>
              <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">
                <strong className="text-zinc-800 dark:text-zinc-200">
                  Angle:{' '}
                </strong>
                {concept.uniqueAngle}
              </p>

              <ul className="mt-2.5 list-disc space-y-1 border-t border-hairline pt-2.5 pl-4 text-[11px] text-zinc-600 dark:text-zinc-400">
                {(concept.outlineBeats ?? []).map((beat, beatIdx) => (
                  <li key={beatIdx}>{beat}</li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
    </article>
  )
}

function ScriptDeliverableCard({
  run,
  scriptDraft,
  promoting,
  promoteError,
  onPromoteScript,
}) {
  const navigate = useNavigate()
  if (!scriptDraft) return null

  const sections = [
    { label: 'Script Title', value: scriptDraft.title },
    { label: 'Hook', value: scriptDraft.hook },
    { label: 'Introduction', value: scriptDraft.introduction },
    { label: 'Main Content', value: scriptDraft.mainContent },
    { label: 'Conclusion', value: scriptDraft.conclusion },
    { label: 'Call to Action', value: scriptDraft.callToAction },
  ]

  async function handleCreateAndOpen() {
    const res = await onPromoteScript()
    if (res?.script?.id) {
      navigate(`/studio/${run.projectId}?scriptId=${res.script.id}`)
    }
  }

  return (
    <article className="surface-card card-elevation rounded-xl border border-hairline p-5">
      <div className="flex flex-col gap-3 border-b border-hairline pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">
              Script Agent 6-Section Preview
            </h3>
            <StatusBadge status="COMPLETED" label="Approval Required" />
          </div>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            Review all sections below. Existing Studio scripts are never modified
            automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {run.appliedScriptId && (
            <button
              type="button"
              onClick={() =>
                navigate(`/studio/${run.projectId}?scriptId=${run.appliedScriptId}`)
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-500/20 dark:text-emerald-300"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Open Script #{run.appliedScriptId} in Studio</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            disabled={promoting}
            onClick={handleCreateAndOpen}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {promoting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {promoting
                ? 'Creating Script...'
                : run.appliedScriptId
                  ? 'Save Another Copy in Studio'
                  : 'Create Script in Studio'}
            </span>
          </button>
        </div>
      </div>

      {promoteError && (
        <p
          role="alert"
          className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/[0.06] px-3.5 py-2 text-xs text-rose-700 dark:text-rose-300"
        >
          {promoteError}
        </p>
      )}

      <div className="mt-4 space-y-3">
        {sections.map((section) => (
          <div
            key={section.label}
            className="rounded-xl border border-hairline surface-subtle p-4"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              {section.label}
            </p>
            <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-zinc-800 dark:text-zinc-200">
              {section.value}
            </p>
          </div>
        ))}

        {scriptDraft.productionNotes && (
          <div className="rounded-xl border border-hairline bg-indigo-500/[0.04] p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Creator Production Notes
            </p>
            <p className="mt-1 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
              {scriptDraft.productionNotes}
            </p>
          </div>
        )}
      </div>
    </article>
  )
}

export default function AgentArtifactsPanel({
  run,
  projectScripts = [],
  projectPackage = null,
  packageLoading = false,
  packageError = null,
  promoting = false,
  promoteError = null,
  onPromoteScript,
  savingPackage = false,
  packageSaveError = null,
  packageSaveConflict = null,
  packageSaveSuccess = null,
  onSaveToPackage,
  onReloadPackage,
}) {
  const [hookSelection, setHookSelection] = useState({ type: 'none', index: null })
  const [selectedTitleIndex, setSelectedTitleIndex] = useState(null)
  const [importSeo, setImportSeo] = useState(false)
  const [selectedThumbnailIndex, setSelectedThumbnailIndex] = useState(null)
  const [userLinkedScriptId, setUserLinkedScriptId] = useState(null)

  if (!run) return null

  const completedSteps = (run.steps ?? []).filter(
    (step) => step.status === 'COMPLETED' && step.output,
  )

  const researchStep = completedSteps.find((s) => s.agentRole === 'RESEARCH')
  const ideaStep = completedSteps.find((s) => s.agentRole === 'IDEA')
  const scriptStep = completedSteps.find((s) => s.agentRole === 'SCRIPT')
  const hookStep = completedSteps.find((s) => s.agentRole === 'HOOK')
  const titleStep = completedSteps.find((s) => s.agentRole === 'TITLE')
  const seoStep = completedSteps.find((s) => s.agentRole === 'SEO')
  const thumbnailStep = completedSteps.find((s) => s.agentRole === 'THUMBNAIL')

  const hasPackagingDeliverables = Boolean(
    hookStep || titleStep || seoStep || thumbnailStep,
  )

  if (!researchStep && !ideaStep && !scriptStep && !hasPackagingDeliverables) {
    return null
  }

  const runCompleted = run.status === 'COMPLETED'
  const isRunActive = run.status === 'PENDING' || run.status === 'RUNNING'

  const defaultLinkedScriptId =
    projectPackage?.exists && projectPackage.linkedScriptId
      ? String(projectPackage.linkedScriptId)
      : run.appliedScriptId
        ? String(run.appliedScriptId)
        : run.targetScriptId
          ? String(run.targetScriptId)
          : ''

  const effectiveLinkedScriptId =
    userLinkedScriptId !== null ? userLinkedScriptId : defaultLinkedScriptId

  const hasHookChoice =
    hookSelection.type === 'improved' ||
    (hookSelection.type === 'variation' && hookSelection.index !== null)
  const hasAnySelection =
    hasHookChoice ||
    selectedTitleIndex !== null ||
    importSeo ||
    selectedThumbnailIndex !== null

  function handleSelectRecommended() {
    if (hookStep?.output) {
      if (hookStep.output.existingHookImproved?.trim()) {
        setHookSelection({ type: 'improved', index: null })
      } else if (hookStep.output.recommendedIndex != null) {
        setHookSelection({
          type: 'variation',
          index: hookStep.output.recommendedIndex,
        })
      }
    }
    if (titleStep?.output?.recommendedIndex != null) {
      setSelectedTitleIndex(titleStep.output.recommendedIndex)
    }
    if (seoStep?.output) {
      setImportSeo(true)
    }
    if (thumbnailStep?.output?.recommendedIndex != null) {
      setSelectedThumbnailIndex(thumbnailStep.output.recommendedIndex)
    }
  }

  function handleClearSelection() {
    setHookSelection({ type: 'none', index: null })
    setSelectedTitleIndex(null)
    setImportSeo(false)
    setSelectedThumbnailIndex(null)
  }

  async function handleSaveSelectedToPackage() {
    if (!onSaveToPackage || !runCompleted || !hasAnySelection || savingPackage) {
      return
    }
    await onSaveToPackage({
      linkedScriptId: effectiveLinkedScriptId || null,
      useImprovedHook: hookSelection.type === 'improved',
      hookVariationIndex:
        hookSelection.type === 'variation' ? hookSelection.index : null,
      titleOptionIndex: selectedTitleIndex,
      importSeo,
      thumbnailConceptIndex: selectedThumbnailIndex,
    })
  }

  const selectionSummaryChips = [
    hasHookChoice
      ? hookSelection.type === 'improved'
        ? 'Hook: Improved'
        : `Hook: Variation #${hookSelection.index + 1}`
      : null,
    selectedTitleIndex !== null
      ? `Title: Option #${selectedTitleIndex + 1}`
      : null,
    importSeo ? 'SEO: Metadata Bundle' : null,
    selectedThumbnailIndex !== null
      ? `Thumbnail: Concept #${selectedThumbnailIndex + 1}`
      : null,
  ].filter(Boolean)

  return (
    <div className="space-y-5">
      {hasPackagingDeliverables && (
        <section
          aria-label="Save Selected Deliverables to Video Package"
          className="surface-card card-elevation rounded-xl border border-indigo-500/30 p-5"
        >
          <div className="flex flex-col gap-3 border-b border-hairline pb-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Layers className="h-4 w-4 text-indigo-500" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">
                  Selective Save to Project Video Package
                </h3>
                {packageLoading ? (
                  <StatusBadge status="PENDING" label="Syncing Package..." />
                ) : projectPackage?.exists ? (
                  <StatusBadge
                    status="READY"
                    label={`Saved Package v${projectPackage.version}`}
                  />
                ) : (
                  <StatusBadge status="IDEA" label="No Package Yet" />
                )}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                Select individual Hook, Title, SEO, and Thumbnail options below,
                then save only your approved choices into this project&apos;s
                persisted Video Package. Unselected fields and Studio scripts are
                never modified silently.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {runCompleted && (
                <>
                  <button
                    type="button"
                    onClick={handleSelectRecommended}
                    className="inline-flex items-center gap-1 rounded-lg border border-hairline surface-subtle px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-indigo-500/60 hover:text-zinc-950 dark:text-zinc-200 dark:hover:text-white"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                    <span>Select Recommended</span>
                  </button>
                  {hasAnySelection && (
                    <button
                      type="button"
                      onClick={handleClearSelection}
                      className="rounded-lg border border-hairline surface-subtle px-2.5 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                    >
                      Clear
                    </button>
                  )}
                </>
              )}
              {projectPackage?.exists && (
                <Link
                  to={`/studio/${run.projectId}?tab=package`}
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1.5 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-500/15 dark:text-indigo-300"
                >
                  <span>Open Video Package</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>

          {!runCompleted && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/[0.06] px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {isRunActive
                  ? 'Run is still executing. Completed cards are shown below; Video Package import unlocks when the run completes.'
                  : 'Run did not complete cleanly. Completed artifacts below remain inspectable, while selective Video Package import requires a COMPLETED run.'}
              </span>
            </div>
          )}

          {packageError && (
            <div
              role="alert"
              className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/[0.06] px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300"
            >
              <span>{packageError}</span>
              <button
                type="button"
                onClick={onReloadPackage}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-rose-500/40 px-2.5 py-1 font-medium hover:bg-rose-500/10"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {packageSaveConflict && (
            <div
              role="alert"
              className="mt-4 flex flex-col gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/[0.08] px-4 py-3 text-xs text-amber-900 sm:flex-row sm:items-center sm:justify-between dark:text-amber-200"
            >
              <div>
                <p className="font-semibold">
                  Version Conflict Detected (409) — Your Selections Are Preserved
                </p>
                <p className="mt-0.5">
                  {packageSaveConflict.message}
                  {packageSaveConflict.currentVersion != null
                    ? ` Latest server version: v${packageSaveConflict.currentVersion}.`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={onReloadPackage}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-amber-500"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reload Latest Package Version</span>
              </button>
            </div>
          )}

          {packageSaveError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/[0.06] px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{packageSaveError}</span>
            </div>
          )}

          {packageSaveSuccess && (
            <div
              role="status"
              className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/35 bg-emerald-500/[0.08] px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-200"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>
                  Saved selected deliverables to Video Package v
                  {packageSaveSuccess.version} at{' '}
                  {formatServerTimestamp(packageSaveSuccess.updatedAt)}.
                  {packageSaveSuccess.linkedScriptTitle
                    ? ` Linked script: ${packageSaveSuccess.linkedScriptTitle}.`
                    : ''}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={`/studio/${run.projectId}?tab=package`}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white shadow-xs transition-colors hover:bg-emerald-500"
                >
                  <span>Edit in Video Package</span>
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </Link>
                {(packageSaveSuccess.linkedScriptId || run.appliedScriptId) && (
                  <Link
                    to={`/studio/${run.projectId}?scriptId=${packageSaveSuccess.linkedScriptId ?? run.appliedScriptId}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-white/70 px-2.5 py-1 text-[11px] font-medium text-emerald-800 transition-colors hover:bg-white dark:bg-zinc-950/60 dark:text-emerald-200 dark:hover:bg-zinc-950"
                  >
                    <span>Open Script Editor</span>
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>
          )}

          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-5">
              <label
                htmlFor="package-linked-script"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Associated Studio Script (Explicit Link)
              </label>
              <select
                id="package-linked-script"
                disabled={!runCompleted}
                value={effectiveLinkedScriptId}
                onChange={(event) => setUserLinkedScriptId(event.target.value)}
                className="w-full rounded-lg border border-hairline surface-subtle px-3 py-2 text-xs font-medium text-zinc-900 focus:border-indigo-500 focus:outline-none disabled:opacity-60 dark:bg-zinc-900 dark:text-zinc-100"
              >
                <option value="">No linked script (keep package project-scoped)</option>
                {projectScripts.map((script) => (
                  <option key={script.id} value={String(script.id)}>
                    Script #{script.id}: {script.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-4">
              <p className="mb-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Current Import Selection
              </p>
              {selectionSummaryChips.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {selectionSummaryChips.map((chip) => (
                    <span
                      key={chip}
                      className="rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2 py-1 text-[11px] font-medium text-indigo-700 dark:text-indigo-300"
                    >
                      {chip}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  No deliverables chosen yet — pick options inside the cards below.
                </p>
              )}
            </div>

            <div className="flex justify-start lg:col-span-3 lg:justify-end">
              <button
                type="button"
                disabled={
                  !runCompleted ||
                  !hasAnySelection ||
                  savingPackage ||
                  packageLoading
                }
                onClick={handleSaveSelectedToPackage}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50 lg:w-auto"
              >
                {savingPackage ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>
                  {savingPackage
                    ? 'Saving to Package...'
                    : 'Save Selected to Video Package'}
                </span>
              </button>
            </div>
          </div>

          {projectPackage?.exists && (
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-hairline pt-2.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              <span>Saved slots in current Video Package:</span>
              <span>
                Title: {projectPackage.selectedTitle ? 'Saved' : 'Empty'}
              </span>
              <span>
                Hook: {projectPackage.selectedHook ? 'Saved' : 'Empty'}
              </span>
              <span>
                SEO: {projectPackage.seoDescription ? 'Saved' : 'Empty'}
              </span>
              <span>
                Thumbnail:{' '}
                {projectPackage.thumbnailImagePrompt ? 'Saved' : 'Empty'}
              </span>
            </div>
          )}
        </section>
      )}

      {hookStep && (
        <HookDeliverableCard
          hookOutput={hookStep.output}
          runCompleted={runCompleted}
          hookSelection={hookSelection}
          onSelectHook={setHookSelection}
        />
      )}

      {titleStep && (
        <TitleDeliverableCard
          titleOutput={titleStep.output}
          runCompleted={runCompleted}
          selectedTitleIndex={selectedTitleIndex}
          onSelectTitle={setSelectedTitleIndex}
        />
      )}

      {seoStep && (
        <SeoDeliverableCard
          seoOutput={seoStep.output}
          runCompleted={runCompleted}
          importSeo={importSeo}
          onToggleImportSeo={setImportSeo}
        />
      )}

      {thumbnailStep && (
        <ThumbnailDeliverableCard
          thumbnailOutput={thumbnailStep.output}
          runCompleted={runCompleted}
          selectedThumbnailIndex={selectedThumbnailIndex}
          onSelectThumbnail={setSelectedThumbnailIndex}
        />
      )}

      {scriptStep && (
        <ScriptDeliverableCard
          run={run}
          scriptDraft={scriptStep.output}
          promoting={promoting}
          promoteError={promoteError}
          onPromoteScript={onPromoteScript}
        />
      )}

      {ideaStep && <IdeaDeliverableCard idea={ideaStep.output} />}
      {researchStep && (
        <ResearchDeliverableCard research={researchStep.output} />
      )}
    </div>
  )
}
