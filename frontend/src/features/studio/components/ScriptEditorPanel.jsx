import { useEffect } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react'
import EmptyState from '../../../components/EmptyState'
import { formatServerTimestamp } from '../../../constants/pipelineStages'
import ScriptAiPreviewCard from './ScriptAiPreviewCard'
import ScriptSectionAiBar from './ScriptSectionAiBar'

const SCRIPT_SECTIONS = [
  {
    key: 'hook',
    label: 'Hook',
    rows: 3,
    placeholder: 'Opening 15-30 seconds to establish stakes and curiosity...',
  },
  {
    key: 'introduction',
    label: 'Introduction',
    rows: 4,
    placeholder: 'Context, promise of the video, and transition into the main points...',
  },
  {
    key: 'mainContent',
    label: 'Main Content',
    rows: 10,
    placeholder: 'Core teaching, walkthrough beats, demonstrations, and transitions...',
  },
  {
    key: 'conclusion',
    label: 'Conclusion',
    rows: 4,
    placeholder: 'Key takeaway summary and payoff...',
  },
  {
    key: 'callToAction',
    label: 'Call to Action',
    rows: 3,
    placeholder: 'Clear viewer next step (related video, subscribe prompt, or resource)...',
  },
]

function SaveStatusPill({ saveStatus, isDirty, hasTitle }) {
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
      <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 px-2.5 py-0.5 text-xs font-medium text-red-700 dark:text-red-300">
        <AlertCircle className="h-3 w-3" aria-hidden="true" />
        <span>Edit conflict</span>
      </span>
    )
  }

  if (saveStatus === 'error') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 px-2.5 py-0.5 text-xs font-medium text-red-700 dark:text-red-300">
        <AlertCircle className="h-3 w-3" aria-hidden="true" />
        <span>Save failed</span>
      </span>
    )
  }

  if (isDirty || saveStatus === 'unsaved') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
        <span>{hasTitle ? 'Unsaved changes' : 'Unsaved (title required)'}</span>
      </span>
    )
  }

  if (saveStatus === 'saved') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        <span>Saved</span>
      </span>
    )
  }

  return null
}

function AiAvailabilityPill({ aiStatus }) {
  if (!aiStatus || aiStatus.loading) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-hairline surface-subtle px-2.5 py-0.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
        <Sparkles className="h-3 w-3" aria-hidden="true" />
        <span>Checking AI...</span>
      </span>
    )
  }

  if (aiStatus.available) {
    return (
      <span
        title={`Server-side ${aiStatus.provider} (${aiStatus.model}) connected`}
        className="inline-flex items-center gap-1 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700 dark:text-indigo-300"
      >
        <Sparkles className="h-3 w-3" aria-hidden="true" />
        <span>{aiStatus.model ?? 'Gemini AI'}</span>
      </span>
    )
  }

  return (
    <span
      title="Set GEMINI_API_KEY in the Spring Boot backend environment to enable AI writing"
      className="inline-flex items-center gap-1 rounded-full border border-zinc-300 bg-zinc-100 px-2.5 py-0.5 text-[11px] font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-400"
    >
      <Sparkles className="h-3 w-3" aria-hidden="true" />
      <span>AI Not Configured</span>
    </span>
  )
}

export default function ScriptEditorPanel({
  isEditingScript,
  isCreatingNew,
  draft,
  savedSnapshot,
  isDirty,
  saveStatus,
  saveError,
  deleting,
  deleteError,
  aiStatus,
  aiLoadingBySection = {},
  aiPreviewsBySection = {},
  aiErrorsBySection = {},
  onRunAiAction,
  onAcceptAiPreview,
  onCancelAiPreview,
  onFieldChange,
  onManualSave,
  onCreateFirstScript,
  onRequestDelete,
  onReloadLatest,
}) {
  useEffect(() => {
    if (!isEditingScript) return undefined

    function handleKeyDown(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        onManualSave()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isEditingScript, onManualSave])

  if (!isEditingScript) {
    return (
      <section className="surface-card card-elevation flex min-h-[420px] items-center justify-center rounded-xl border border-hairline p-6">
        <EmptyState
          icon={FileText}
          title="No script selected"
          description="Create a script for this project to start drafting your Hook, Introduction, Main Content, Conclusion, and Call to Action."
          onAction={onCreateFirstScript}
          actionLabel="Create First Script"
          className="w-full max-w-lg"
        />
      </section>
    )
  }

  return (
    <section
      aria-label="Script editor"
      className="surface-card card-elevation flex flex-col rounded-xl border border-hairline"
    >
      <div className="flex flex-col gap-3 border-b border-hairline px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-100">
              {isCreatingNew ? 'New Script Draft' : 'Script Editor'}
            </h3>
            <SaveStatusPill
              saveStatus={saveStatus}
              isDirty={isDirty}
              hasTitle={Boolean(draft.title.trim())}
            />
            <AiAvailabilityPill aiStatus={aiStatus} />
          </div>
          <p className="mt-1 text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
            {savedSnapshot
              ? `Version ${savedSnapshot.version + 1} • Last saved ${formatServerTimestamp(savedSnapshot.updatedAt)} • Autosave enabled (Ctrl+S)`
              : 'Enter a script title to enable autosave and database persistence (Ctrl+S)'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {savedSnapshot && (
            <button
              type="button"
              disabled={deleting || saveStatus === 'saving'}
              onClick={onRequestDelete}
              className="inline-flex items-center gap-1.5 rounded-lg border border-hairline surface-subtle px-3 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:border-red-500/40 hover:text-red-600 focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:outline-none disabled:opacity-50 dark:text-zinc-300 dark:hover:border-red-400/40 dark:hover:text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete</span>
            </button>
          )}

          <button
            type="button"
            disabled={saveStatus === 'saving' || saveStatus === 'conflict'}
            onClick={onManualSave}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-500 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{saveStatus === 'saving' ? 'Saving...' : 'Save'}</span>
          </button>
        </div>
      </div>

      <div className="space-y-6 p-5">
        {saveStatus === 'conflict' && (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-xl border border-red-500/30 bg-red-500/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5 text-xs">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold text-red-800 dark:text-red-200">
                  Save conflict detected — newer changes exist on the server
                </p>
                <p className="mt-0.5 text-red-700 dark:text-red-300">
                  {saveError} Your unsaved edits remain in the editor so you can copy
                  anything needed before reloading.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onReloadLatest}
              className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-red-500/30 bg-white px-3 py-1.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 sm:self-auto dark:bg-zinc-900 dark:text-red-300 dark:hover:bg-red-950/40"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reload Latest</span>
            </button>
          </div>
        )}

        {(saveStatus === 'error' || deleteError) && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/[0.06] px-4 py-3 text-xs text-red-700 dark:text-red-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{deleteError || saveError}</span>
          </div>
        )}

        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="script-title"
              className="text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Script Title <span className="text-red-500">*</span>
            </label>

            <ScriptSectionAiBar
              fieldKey="title"
              sectionLabel="Script Title"
              currentValue={draft.title}
              loadingAction={aiLoadingBySection.title}
              aiAvailable={Boolean(aiStatus?.available)}
              onTriggerAction={onRunAiAction}
            />
          </div>

          <input
            id="script-title"
            type="text"
            maxLength={160}
            value={draft.title}
            onChange={(event) => onFieldChange('title', event.target.value)}
            placeholder="e.g. Main Episode Draft v1"
            className="w-full rounded-lg border border-hairline surface-subtle px-3.5 py-2.5 text-sm font-medium text-zinc-950 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
          />

          {aiErrorsBySection.title && (
            <div
              role="alert"
              className="mt-2 flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/[0.06] px-3 py-2 text-xs text-red-700 dark:text-red-300"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{aiErrorsBySection.title}</span>
            </div>
          )}

          <ScriptAiPreviewCard
            sectionLabel="Script Title"
            preview={aiPreviewsBySection.title}
            onAccept={() => onAcceptAiPreview('title')}
            onCancel={() => onCancelAiPreview('title')}
          />
        </div>

        {SCRIPT_SECTIONS.map((section) => (
          <div key={section.key} className="border-t border-hairline pt-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <label
                  htmlFor={`script-${section.key}`}
                  className="text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  {section.label}
                </label>
                <span className="text-[11px] tabular-nums text-zinc-400 dark:text-zinc-500">
                  {draft[section.key].length} chars
                </span>
              </div>

              <ScriptSectionAiBar
                fieldKey={section.key}
                sectionLabel={section.label}
                currentValue={draft[section.key]}
                loadingAction={aiLoadingBySection[section.key]}
                aiAvailable={Boolean(aiStatus?.available)}
                onTriggerAction={onRunAiAction}
              />
            </div>

            <textarea
              id={`script-${section.key}`}
              rows={section.rows}
              value={draft[section.key]}
              onChange={(event) => onFieldChange(section.key, event.target.value)}
              placeholder={section.placeholder}
              className="w-full rounded-lg border border-hairline surface-subtle px-3.5 py-2.5 text-sm leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
            />

            {aiErrorsBySection[section.key] && (
              <div
                role="alert"
                className="mt-2 flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/[0.06] px-3 py-2 text-xs text-red-700 dark:text-red-300"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{aiErrorsBySection[section.key]}</span>
              </div>
            )}

            <ScriptAiPreviewCard
              sectionLabel={section.label}
              preview={aiPreviewsBySection[section.key]}
              onAccept={() => onAcceptAiPreview(section.key)}
              onCancel={() => onCancelAiPreview(section.key)}
            />
          </div>
        ))}
      </div>
    </section>
  )
}
