import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowUpRight,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Globe,
  Image,
  Info,
  Link2,
  Loader2,
  Package,
  RefreshCw,
  RotateCcw,
  Save,
  Zap,
} from 'lucide-react'
import EmptyState from '../../../components/EmptyState'
import { formatServerTimestamp } from '../../../constants/pipelineStages'
import { PACKAGE_LIMITS } from '../hooks/useVideoPackage'
import ChipListEditor from './ChipListEditor'

function PackageSaveStatusPill({ saveStatus, exists }) {
  if (saveStatus === 'saving') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:text-indigo-300">
        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
        <span>Saving...</span>
      </span>
    )
  }

  if (saveStatus === 'conflict') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:text-amber-300">
        <AlertCircle className="h-3 w-3" aria-hidden="true" />
        <span>Version Conflict (409)</span>
      </span>
    )
  }

  if (saveStatus === 'error') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 text-xs font-medium text-rose-700 dark:text-rose-300">
        <AlertCircle className="h-3 w-3" aria-hidden="true" />
        <span>Save failed</span>
      </span>
    )
  }

  if (saveStatus === 'unsaved') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
        <span
          className="h-1.5 w-1.5 rounded-full bg-amber-500"
          aria-hidden="true"
        />
        <span>{exists ? 'Unsaved changes' : 'Ready to create'}</span>
      </span>
    )
  }

  if (saveStatus === 'saved' && exists) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        <span>Saved</span>
      </span>
    )
  }

  return null
}

function SectionSaveButton({
  visible,
  saving,
  label,
  onClick,
}) {
  if (!visible) return null

  return (
    <button
      type="button"
      disabled={saving}
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/35 bg-indigo-500/10 px-3 py-1.5 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-50 dark:text-indigo-300"
    >
      {saving ? (
        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
      ) : (
        <Save className="h-3 w-3" aria-hidden="true" />
      )}
      <span>{label}</span>
    </button>
  )
}

export default function VideoPackageEditorPanel({
  projectId,
  projectScripts = [],
  loading = false,
  savedPackage = null,
  loadError = null,
  draft,
  dirtyFields = {},
  hasUnsavedChanges = false,
  isInitialAuthoring = false,
  saving = false,
  saveStatus = 'idle',
  saveError = null,
  conflictInfo = null,
  lastSavedMessage = null,
  onStartAuthoring,
  onCreateBlankPackage,
  onFieldChange,
  onDiscardChanges,
  onSavePackage,
  onSaveFields,
  onReloadPackage,
  onOpenLinkedScript,
}) {
  const [copiedField, setCopiedField] = useState(null)
  const copyTimerRef = useRef(null)

  const exists = Boolean(savedPackage?.exists)
  const editorActive = exists || isInitialAuthoring

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (!editorActive) return undefined

    function handleKeyDown(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        if (!saving && (hasUnsavedChanges || !exists)) {
          onSavePackage()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [editorActive, saving, hasUnsavedChanges, exists, onSavePackage])

  async function handleCopyText(fieldKey, value) {
    if (!value || !navigator?.clipboard?.writeText) return
    try {
      await navigator.clipboard.writeText(value)
      setCopiedField(fieldKey)
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current)
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedField(null)
      }, 2000)
    } catch {
      // Clipboard write unavailable; ignore cleanly
    }
  }

  if (loading && !savedPackage) {
    return (
      <section className="surface-card card-elevation rounded-xl border border-hairline p-6">
        <div className="space-y-4">
          <div className="h-12 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-900" />
          <div className="h-44 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-900" />
          <div className="h-56 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-900" />
        </div>
      </section>
    )
  }

  if (loadError && !savedPackage) {
    return (
      <section className="surface-card card-elevation rounded-xl border border-hairline p-6">
        <EmptyState
          icon={AlertCircle}
          badgeLabel="Unavailable"
          badgeStatus="unavailable"
          title="Unable to load Video Package"
          description={loadError}
          onAction={() => onReloadPackage({ discardDraft: false })}
          actionLabel="Retry"
        />
      </section>
    )
  }

  if (!editorActive) {
    return (
      <section className="surface-card card-elevation rounded-xl border border-hairline p-6 sm:p-8">
        <EmptyState
          icon={Package}
          badgeLabel="No Package Saved"
          badgeStatus="IDEA"
          title="No Video Package created for this project yet"
          description="Create a Video Package manually here to edit your final Title, Hook, SEO metadata, and Thumbnail prompt — or run the Packaging AI Agents to import generated options."
        />

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={onStartAuthoring}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-500 disabled:opacity-50"
          >
            <Package className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Start Video Package</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={onCreateBlankPackage}
            className="inline-flex items-center gap-1.5 rounded-lg border border-hairline surface-subtle px-4 py-2 text-xs font-medium text-zinc-700 transition-colors hover:text-zinc-950 disabled:opacity-50 dark:text-zinc-200 dark:hover:text-white"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Initialize Empty Package</span>
          </button>

          <Link
            to={`/agents?projectId=${projectId}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-4 py-2 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-500/15 dark:text-indigo-300"
          >
            <Bot className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Generate with AI Agents</span>
          </Link>
        </div>

        {saveError && (
          <p
            role="alert"
            className="mx-auto mt-4 max-w-lg rounded-lg border border-rose-500/30 bg-rose-500/[0.06] px-3.5 py-2 text-center text-xs text-rose-700 dark:text-rose-300"
          >
            {saveError}
          </p>
        )}

        {conflictInfo && (
          <div
            role="alert"
            className="mx-auto mt-4 flex max-w-lg flex-col items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/[0.08] px-4 py-3 text-center text-xs text-amber-900 dark:text-amber-200"
          >
            <p className="font-semibold">{conflictInfo.message}</p>
            <button
              type="button"
              onClick={() => onReloadPackage({ discardDraft: true })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-amber-500"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Load Existing Video Package</span>
            </button>
          </div>
        )}
      </section>
    )
  }

  const hookTitleDirty = Boolean(
    dirtyFields.selectedTitle || dirtyFields.selectedHook,
  )
  const seoDirty = Boolean(
    dirtyFields.seoDescription ||
      dirtyFields.seoKeywords ||
      dirtyFields.seoTags ||
      dirtyFields.seoHashtags,
  )
  const thumbDirty = Boolean(
    dirtyFields.thumbnailConceptName ||
      dirtyFields.thumbnailOverlayText ||
      dirtyFields.thumbnailVisualDirection ||
      dirtyFields.thumbnailImagePrompt,
  )
  const linkDirty = Boolean(dirtyFields.linkedScriptId)

  const linkedScriptInProject = projectScripts.find(
    (s) => String(s.id) === String(draft.linkedScriptId),
  )

  return (
    <div className="space-y-5">
      {/* Top Save, Version & Script-Link Bar */}
      <section
        aria-label="Video Package Controls and Linked Script"
        className="surface-card card-elevation rounded-xl border border-hairline p-5"
      >
        <div className="flex flex-col gap-4 border-b border-hairline pb-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Package className="h-4 w-4 text-indigo-500" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">
                Editable Video Package
              </h2>
              {exists && (
                <span className="rounded-md border border-hairline surface-subtle px-2 py-0.5 text-[11px] font-medium tabular-nums text-zinc-600 dark:text-zinc-300">
                  v{savedPackage.version}
                </span>
              )}
              <PackageSaveStatusPill saveStatus={saveStatus} exists={exists} />
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              {exists ? (
                <>
                  <span>
                    Created {formatServerTimestamp(savedPackage.createdAt)}
                  </span>
                  <span>
                    Updated {formatServerTimestamp(savedPackage.updatedAt)}
                  </span>
                  {savedPackage.sourceRunId != null && (
                    <Link
                      to={`/agents?projectId=${projectId}&runId=${savedPackage.sourceRunId}`}
                      className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      <Bot className="h-3 w-3" aria-hidden="true" />
                      <span>Source: Agent Run #{savedPackage.sourceRunId}</span>
                    </Link>
                  )}
                </>
              ) : (
                <span>
                  Drafting initial Video Package — press Save to persist via POST.
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasUnsavedChanges && (
              <button
                type="button"
                disabled={saving}
                onClick={onDiscardChanges}
                className="inline-flex items-center gap-1.5 rounded-lg border border-hairline surface-subtle px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:text-zinc-950 disabled:opacity-50 dark:text-zinc-300 dark:hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Discard Edits</span>
              </button>
            )}

            <button
              type="button"
              disabled={saving || (exists && !hasUnsavedChanges)}
              onClick={() => onSavePackage()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {saving
                  ? 'Saving...'
                  : exists
                    ? 'Save Changes (Ctrl+S)'
                    : 'Create & Save Package'}
              </span>
            </button>
          </div>
        </div>

        {conflictInfo && (
          <div
            role="alert"
            className="mt-4 flex flex-col gap-3 rounded-xl border border-amber-500/40 bg-amber-500/[0.08] px-4 py-3 text-xs text-amber-900 lg:flex-row lg:items-center lg:justify-between dark:text-amber-200"
          >
            <div>
              <p className="font-semibold">
                Version Conflict Detected (409) — Unsaved Edits Preserved
              </p>
              <p className="mt-0.5">
                {conflictInfo.message}
                {conflictInfo.currentVersion != null
                  ? ` Server version is now v${conflictInfo.currentVersion}.`
                  : ''}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onReloadPackage({ discardDraft: false })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-amber-500"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sync Server Version (Keep My Draft)</span>
              </button>
              <button
                type="button"
                onClick={() => onReloadPackage({ discardDraft: true })}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 px-3 py-1.5 text-xs font-medium hover:bg-amber-500/15"
              >
                <span>Discard Draft & Load Server</span>
              </button>
            </div>
          </div>
        )}

        {saveError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/[0.06] px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{saveError}</span>
          </div>
        )}

        {lastSavedMessage && !saveError && !conflictInfo && (
          <div
            role="status"
            className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06] px-3.5 py-2 text-xs text-emerald-800 dark:text-emerald-200"
          >
            <CheckCircle2
              className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            <span>{lastSavedMessage}</span>
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-6">
            <div className="mb-1.5 flex items-center gap-2">
              <label
                htmlFor="package-editor-linked-script"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                <Link2 className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
                <span>Linked Studio Script</span>
              </label>
              {linkDirty && (
                <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                  Link changed
                </span>
              )}
            </div>
            <select
              id="package-editor-linked-script"
              value={draft.linkedScriptId}
              onChange={(event) =>
                onFieldChange('linkedScriptId', event.target.value)
              }
              className="w-full rounded-lg border border-hairline surface-subtle px-3 py-2 text-xs font-medium text-zinc-900 focus:border-indigo-500 focus:outline-none dark:bg-zinc-900 dark:text-zinc-100"
            >
              <option value="">None — project-scoped Video Package</option>
              {projectScripts.map((script) => (
                <option key={script.id} value={String(script.id)}>
                  Script #{script.id}: {script.title}
                </option>
              ))}
              {draft.linkedScriptId && !linkedScriptInProject && (
                <option value={draft.linkedScriptId}>
                  Script #{draft.linkedScriptId}
                  {savedPackage?.linkedScriptTitle
                    ? `: ${savedPackage.linkedScriptTitle}`
                    : ''}
                </option>
              )}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:col-span-6 lg:justify-end">
            <SectionSaveButton
              visible={exists && linkDirty}
              saving={saving}
              label="Save Script Link"
              onClick={() =>
                onSaveFields(['linkedScriptId'], {
                  successLabel: 'Linked script updated and',
                })
              }
            />

            {linkedScriptInProject && onOpenLinkedScript && (
              <button
                type="button"
                onClick={() => onOpenLinkedScript(linkedScriptInProject.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-hairline surface-subtle px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:text-zinc-950 dark:text-zinc-200 dark:hover:text-white"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open Linked Script</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}

            <Link
              to={`/agents?projectId=${projectId}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-hairline surface-subtle px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:text-zinc-950 dark:text-zinc-200 dark:hover:text-white"
            >
              <Bot className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Packaging Agents</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Section 1: Title & Opening Hook */}
      <section
        aria-label="Title and Hook Package Section"
        className="surface-card card-elevation rounded-xl border border-hairline p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-amber-500" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">
              Hook &amp; YouTube Title
            </h3>
            {hookTitleDirty && (
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                Unsaved edits
              </span>
            )}
          </div>
          <SectionSaveButton
            visible={exists && hookTitleDirty}
            saving={saving}
            label="Save Title & Hook"
            onClick={() =>
              onSaveFields(['selectedTitle', 'selectedHook'], {
                successLabel: 'Title & Hook',
              })
            }
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="pkg-selected-title"
              className="text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Selected YouTube Title
            </label>
            <span className="text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
              {draft.selectedTitle.length}/{PACKAGE_LIMITS.selectedTitle}
            </span>
          </div>
          <input
            id="pkg-selected-title"
            type="text"
            maxLength={PACKAGE_LIMITS.selectedTitle}
            value={draft.selectedTitle}
            onChange={(event) =>
              onFieldChange('selectedTitle', event.target.value)
            }
            placeholder="Enter the final YouTube video title..."
            className="w-full rounded-xl border border-hairline surface-subtle px-3.5 py-2 text-sm font-medium text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="pkg-selected-hook"
              className="text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Selected Opening Hook
            </label>
            <span className="text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
              {draft.selectedHook.length.toLocaleString()}/
              {PACKAGE_LIMITS.selectedHook.toLocaleString()}
            </span>
          </div>
          <textarea
            id="pkg-selected-hook"
            rows={4}
            maxLength={PACKAGE_LIMITS.selectedHook}
            value={draft.selectedHook}
            onChange={(event) =>
              onFieldChange('selectedHook', event.target.value)
            }
            placeholder="Enter the approved opening seconds / retention hook..."
            className="w-full rounded-xl border border-hairline surface-subtle px-3.5 py-2.5 text-sm leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
          />
        </div>
      </section>

      {/* Section 2: SEO Metadata */}
      <section
        aria-label="SEO Metadata Package Section"
        className="surface-card card-elevation rounded-xl border border-hairline p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-sky-500" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">
              SEO Description, Keywords, Tags &amp; Hashtags
            </h3>
            {seoDirty && (
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                Unsaved edits
              </span>
            )}
          </div>
          <SectionSaveButton
            visible={exists && seoDirty}
            saving={saving}
            label="Save SEO Metadata"
            onClick={() =>
              onSaveFields(
                ['seoDescription', 'seoKeywords', 'seoTags', 'seoHashtags'],
                { successLabel: 'SEO Metadata' },
              )
            }
          />
        </div>

        <div className="flex items-start gap-2 rounded-lg border border-amber-500/25 bg-amber-500/[0.05] px-3 py-2 text-[11px] text-amber-800 dark:text-amber-200">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            Search volume and keyword difficulty metrics remain unavailable
            until YouTube Analytics / search telemetry is connected.
          </span>
        </div>

        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="pkg-seo-description"
              className="text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              YouTube Video Description
            </label>
            <div className="flex items-center gap-2">
              {draft.seoDescription && (
                <button
                  type="button"
                  onClick={() =>
                    handleCopyText('seoDescription', draft.seoDescription)
                  }
                  className="inline-flex items-center gap-1 rounded-md border border-hairline surface-subtle px-2 py-0.5 text-[11px] font-medium text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
                >
                  {copiedField === 'seoDescription' ? (
                    <Check
                      className="h-3 w-3 text-emerald-500"
                      aria-hidden="true"
                    />
                  ) : (
                    <Copy className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>
                    {copiedField === 'seoDescription' ? 'Copied' : 'Copy'}
                  </span>
                </button>
              )}
              <span className="text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                {draft.seoDescription.length.toLocaleString()}/
                {PACKAGE_LIMITS.seoDescription.toLocaleString()}
              </span>
            </div>
          </div>
          <textarea
            id="pkg-seo-description"
            rows={5}
            maxLength={PACKAGE_LIMITS.seoDescription}
            value={draft.seoDescription}
            onChange={(event) =>
              onFieldChange('seoDescription', event.target.value)
            }
            placeholder="Write or refine your searchable YouTube description, timestamps, and summary..."
            className="w-full rounded-xl border border-hairline surface-subtle px-3.5 py-2.5 text-sm leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
          />
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <ChipListEditor
            id="pkg-seo-keywords"
            label="Target Keywords"
            hint="Press Enter or comma to add"
            items={draft.seoKeywords}
            maxItems={PACKAGE_LIMITS.seoKeywordsMaxItems}
            maxLength={PACKAGE_LIMITS.seoKeywordsMaxLength}
            placeholder="e.g., spring boot h2"
            dirty={Boolean(dirtyFields.seoKeywords)}
            onChange={(next) => onFieldChange('seoKeywords', next)}
          />

          <ChipListEditor
            id="pkg-seo-tags"
            label="YouTube Tags"
            hint="Press Enter or comma to add"
            items={draft.seoTags}
            maxItems={PACKAGE_LIMITS.seoTagsMaxItems}
            maxLength={PACKAGE_LIMITS.seoTagsMaxLength}
            placeholder="e.g., java backend tutorial"
            dirty={Boolean(dirtyFields.seoTags)}
            onChange={(next) => onFieldChange('seoTags', next)}
          />

          <ChipListEditor
            id="pkg-seo-hashtags"
            label="Hashtags"
            hint="No spaces; # added automatically"
            items={draft.seoHashtags}
            maxItems={PACKAGE_LIMITS.seoHashtagsMaxItems}
            maxLength={PACKAGE_LIMITS.seoHashtagsMaxLength}
            placeholder="e.g., #CreatorOS"
            isHashtag
            dirty={Boolean(dirtyFields.seoHashtags)}
            onChange={(next) => onFieldChange('seoHashtags', next)}
          />
        </div>
      </section>

      {/* Section 3: Thumbnail Concept & Image Prompt */}
      <section
        aria-label="Thumbnail Concept and Prompt Package Section"
        className="surface-card card-elevation rounded-xl border border-hairline p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
          <div className="flex items-center gap-2">
            <Image className="h-4 w-4 text-fuchsia-500" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">
              Thumbnail Concept &amp; Generation Prompt
            </h3>
            {thumbDirty && (
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                Unsaved edits
              </span>
            )}
          </div>
          <SectionSaveButton
            visible={exists && thumbDirty}
            saving={saving}
            label="Save Thumbnail Brief"
            onClick={() =>
              onSaveFields(
                [
                  'thumbnailConceptName',
                  'thumbnailOverlayText',
                  'thumbnailVisualDirection',
                  'thumbnailImagePrompt',
                ],
                { successLabel: 'Thumbnail brief' },
              )
            }
          />
        </div>

        <div className="flex items-start gap-2 rounded-lg border border-sky-500/25 bg-sky-500/[0.05] px-3 py-2 text-[11px] text-sky-900 dark:text-sky-200">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            Concept brief and prompt only — automated thumbnail rendering is
            deferred to Milestone 5 media generation.
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="pkg-thumb-concept"
                className="text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Thumbnail Concept Name
              </label>
              <span className="text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                {draft.thumbnailConceptName.length}/
                {PACKAGE_LIMITS.thumbnailConceptName}
              </span>
            </div>
            <input
              id="pkg-thumb-concept"
              type="text"
              maxLength={PACKAGE_LIMITS.thumbnailConceptName}
              value={draft.thumbnailConceptName}
              onChange={(event) =>
                onFieldChange('thumbnailConceptName', event.target.value)
              }
              placeholder="e.g., Split-Screen Latency Shock"
              className="w-full rounded-xl border border-hairline surface-subtle px-3.5 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="pkg-thumb-overlay"
                className="text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Overlay Text (2–4 Bold Words)
              </label>
              <span className="text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                {draft.thumbnailOverlayText.length}/
                {PACKAGE_LIMITS.thumbnailOverlayText}
              </span>
            </div>
            <input
              id="pkg-thumb-overlay"
              type="text"
              maxLength={PACKAGE_LIMITS.thumbnailOverlayText}
              value={draft.thumbnailOverlayText}
              onChange={(event) =>
                onFieldChange('thumbnailOverlayText', event.target.value)
              }
              placeholder="e.g., ZERO DOWNTIME?"
              className="w-full rounded-xl border border-hairline surface-subtle px-3.5 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
            />
          </div>
        </div>

        {draft.thumbnailOverlayText.trim() && (
          <div className="rounded-lg border border-hairline bg-zinc-950 px-4 py-2.5 text-center dark:bg-black/60">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              Overlay Text Preview
            </p>
            <p className="mt-0.5 text-sm font-bold tracking-tight text-white">
              {draft.thumbnailOverlayText}
            </p>
          </div>
        )}

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="pkg-thumb-direction"
              className="text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Visual &amp; Typography Direction
            </label>
            <span className="text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
              {draft.thumbnailVisualDirection.length.toLocaleString()}/
              {PACKAGE_LIMITS.thumbnailVisualDirection.toLocaleString()}
            </span>
          </div>
          <textarea
            id="pkg-thumb-direction"
            rows={4}
            maxLength={PACKAGE_LIMITS.thumbnailVisualDirection}
            value={draft.thumbnailVisualDirection}
            onChange={(event) =>
              onFieldChange('thumbnailVisualDirection', event.target.value)
            }
            placeholder="Describe subject framing, lighting, color contrast, facial expression, and typography hierarchy..."
            className="w-full rounded-xl border border-hairline surface-subtle px-3.5 py-2.5 text-sm leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
          />
        </div>

        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="pkg-thumb-prompt"
              className="text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Image-Generation Prompt
            </label>
            <div className="flex items-center gap-2">
              {draft.thumbnailImagePrompt && (
                <button
                  type="button"
                  onClick={() =>
                    handleCopyText(
                      'thumbnailImagePrompt',
                      draft.thumbnailImagePrompt,
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-md border border-hairline surface-subtle px-2 py-0.5 text-[11px] font-medium text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
                >
                  {copiedField === 'thumbnailImagePrompt' ? (
                    <Check
                      className="h-3 w-3 text-emerald-500"
                      aria-hidden="true"
                    />
                  ) : (
                    <Copy className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>
                    {copiedField === 'thumbnailImagePrompt'
                      ? 'Copied'
                      : 'Copy Prompt'}
                  </span>
                </button>
              )}
              <span className="text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                {draft.thumbnailImagePrompt.length.toLocaleString()}/
                {PACKAGE_LIMITS.thumbnailImagePrompt.toLocaleString()}
              </span>
            </div>
          </div>
          <textarea
            id="pkg-thumb-prompt"
            rows={4}
            maxLength={PACKAGE_LIMITS.thumbnailImagePrompt}
            value={draft.thumbnailImagePrompt}
            onChange={(event) =>
              onFieldChange('thumbnailImagePrompt', event.target.value)
            }
            placeholder="Detailed composition prompt ready for an external image generator..."
            className="w-full rounded-xl border border-hairline surface-subtle px-3.5 py-2.5 font-mono text-xs leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
          />
        </div>
      </section>
    </div>
  )
}
