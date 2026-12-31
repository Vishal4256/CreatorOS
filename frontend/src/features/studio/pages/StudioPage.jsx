import { useEffect, useState } from 'react'
import {
  Link,
  Navigate,
  useBlocker,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  Clapperboard,
  FileText,
  FolderKanban,
  Package,
  Plus,
} from 'lucide-react'
import EmptyState from '../../../components/EmptyState'
import PlaceholderPage from '../../../components/PlaceholderPage'
import StatusBadge from '../../../components/StatusBadge'
import { formatServerTimestamp } from '../../../constants/pipelineStages'
import { useProjects } from '../../../hooks/useProjects'
import VideoPackageEditorPanel from '../../packaging/components/VideoPackageEditorPanel'
import { useVideoPackage } from '../../packaging/hooks/useVideoPackage'
import ProductionWorkflowBar from '../components/ProductionWorkflowBar'
import ScriptEditorPanel from '../components/ScriptEditorPanel'
import ScriptListPanel from '../components/ScriptListPanel'
import StudioConfirmDialog from '../components/StudioConfirmDialog'
import StudioProjectHeader from '../components/StudioProjectHeader'
import { useScriptAiAssist } from '../hooks/useScriptAiAssist'
import { useStudioWorkspace } from '../hooks/useStudioWorkspace'

function StudioProjectSelector() {
  const { projects, loading, error, reload } = useProjects('ALL')

  return (
    <PlaceholderPage
      title="AI Video Studio"
      description="Select a saved video project to open its production workflow and script editor."
      badgeLabel="Local Workspace DB"
      badgeStatus="IDEA"
      icon={Clapperboard}
      noticeTitle="Hybrid manual and Gemini-assisted studio workspace"
      noticeDescription="Scripts and production stages persist per project in the Spring Boot H2 database. Gemini AI generates previews per section without overwriting manual drafts until accepted."
      action={{ label: 'Manage Projects', to: '/projects' }}
    >
      <section className="surface-card card-elevation rounded-xl border border-hairline p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">
              Select a Project to Open
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Choose an existing project from your workspace database or create a new one.
            </p>
          </div>
          <Link
            to="/projects?create=true"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-500"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New Project</span>
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="h-28 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-900"
              />
            ))}
          </div>
        ) : error ? (
          <EmptyState
            icon={AlertCircle}
            badgeLabel="Backend Unavailable"
            badgeStatus="unavailable"
            title="Unable to load workspace projects"
            description={error}
            onAction={reload}
            actionLabel="Retry"
          />
        ) : projects.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="No projects created yet"
            description="Create a video project first so you can manage its production stages and scripts inside Studio."
            action={{ label: 'Create First Project', to: '/projects?create=true' }}
          />
        ) : (
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <Link
                key={project.id}
                to={`/studio/${project.id}`}
                className="surface-subtle group flex flex-col justify-between rounded-xl border border-hairline p-4 transition-all hover:border-indigo-500/40 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none dark:hover:border-indigo-400/40"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge status={project.status} />
                    <ArrowRight
                      className="h-4 w-4 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-500"
                      aria-hidden="true"
                    />
                  </div>
                  <h4 className="mt-3 line-clamp-2 text-sm font-semibold text-zinc-950 dark:text-zinc-100">
                    {project.title}
                  </h4>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    {project.category}
                    {project.format ? ` • ${project.format}` : ''}
                  </p>
                </div>

                <p className="mt-4 border-t border-hairline pt-2.5 text-[11px] tabular-nums text-zinc-400 dark:text-zinc-500">
                  Updated {formatServerTimestamp(project.updatedAt)}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </PlaceholderPage>
  )
}

function StudioProjectWorkspace({ projectId, initialScriptId }) {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const activeView =
    searchParams.get('tab') === 'package' ? 'package' : 'script'
  const { projects: allProjects } = useProjects('ALL')
  const {
    loading,
    project,
    projectError,
    projectErrorStatus,
    scripts,
    activeScriptId,
    editorSessionId,
    isCreatingNew,
    isEditingScript,
    draft,
    savedSnapshot,
    isDirty,
    hasUnsavedChanges,
    saveStatus,
    saveError,
    stageSaving,
    stageError,
    deleting,
    deleteError,
    updateDraftField,
    saveScript,
    selectScriptById,
    startNewScript,
    reloadActiveScript,
    deleteActiveScript,
    changeProjectStage,
  } = useStudioWorkspace(projectId, initialScriptId)

  const packageWorkspace = useVideoPackage(projectId)

  const {
    aiStatus,
    loadingBySection: aiLoadingBySection,
    previewsBySection: aiPreviewsBySection,
    errorsBySection: aiErrorsBySection,
    runAiAction,
    acceptPreview,
    cancelPreview,
  } = useScriptAiAssist({
    projectId,
    activeScriptId,
    editorSessionId,
    draft,
    onApplyText: updateDraftField,
  })

  const [pendingScriptAction, setPendingScriptAction] = useState(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [resolvingDialog, setResolvingDialog] = useState(false)

  const hasAnyUnsavedChanges =
    hasUnsavedChanges || packageWorkspace.hasUnsavedChanges

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      hasAnyUnsavedChanges &&
      currentLocation.pathname !== nextLocation.pathname,
  )

  useEffect(() => {
    if (!hasAnyUnsavedChanges) return undefined

    function handleBeforeUnload(event) {
      event.preventDefault()
      event.returnValue = ''
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [hasAnyUnsavedChanges])

  function handleSelectView(nextView) {
    if (nextView === activeView) return
    const nextParams = new URLSearchParams(searchParams)
    if (nextView === 'package') {
      nextParams.set('tab', 'package')
    } else {
      nextParams.delete('tab')
    }
    setSearchParams(nextParams, { replace: true })
  }

  function runScriptSwitch(action) {
    if (action.type === 'select') {
      selectScriptById(action.scriptId)
    } else if (action.type === 'new') {
      startNewScript()
    }
  }

  function handleRequestSelectScript(scriptId) {
    if (!isCreatingNew && scriptId === activeScriptId) return
    if (hasUnsavedChanges) {
      setPendingScriptAction({ type: 'select', scriptId })
      return
    }
    selectScriptById(scriptId)
  }

  function handleOpenLinkedScript(scriptId) {
    handleSelectView('script')
    handleRequestSelectScript(scriptId)
  }

  function handleRequestNewScript() {
    if (isCreatingNew && !activeScriptId) return
    if (hasUnsavedChanges) {
      setPendingScriptAction({ type: 'new' })
      return
    }
    startNewScript()
  }

  async function handleResolvePendingScript(saveFirst) {
    if (!pendingScriptAction) return
    const action = pendingScriptAction

    if (saveFirst) {
      setResolvingDialog(true)
      const ok = await saveScript({ manual: true })
      setResolvingDialog(false)
      if (!ok) {
        setPendingScriptAction(null)
        return
      }
    }

    setPendingScriptAction(null)
    runScriptSwitch(action)
  }

  async function handleResolveRouteBlocker(saveFirst) {
    if (blocker.state !== 'blocked') return

    if (saveFirst) {
      setResolvingDialog(true)
      let ok = true
      if (hasUnsavedChanges) {
        ok = await saveScript({ manual: true })
      }
      if (ok && packageWorkspace.hasUnsavedChanges) {
        ok = await packageWorkspace.savePackage()
      }
      setResolvingDialog(false)
      if (!ok) {
        blocker.reset()
        return
      }
    }

    blocker.proceed()
  }

  async function handleConfirmDelete() {
    const deletedId = activeScriptId
    const ok = await deleteActiveScript()
    if (ok) {
      setDeleteDialogOpen(false)
      if (
        deletedId != null &&
        packageWorkspace.savedPackage?.linkedScriptId === deletedId
      ) {
        packageWorkspace.reloadPackage({
          discardDraft: !packageWorkspace.hasUnsavedChanges,
        })
      }
    }
  }

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="h-32 animate-pulse rounded-xl bg-zinc-200/70 dark:bg-zinc-900" />
        <div className="h-28 animate-pulse rounded-xl bg-zinc-200/70 dark:bg-zinc-900" />
        <div className="h-96 animate-pulse rounded-xl bg-zinc-200/70 dark:bg-zinc-900" />
      </div>
    )
  }

  if (projectError || !project) {
    const isNotFound = projectErrorStatus === 404 || projectErrorStatus === 400
    return (
      <PlaceholderPage
        title={isNotFound ? 'Project Not Found' : 'Studio Unavailable'}
        description={
          isNotFound
            ? `No project with identifier "${projectId}" exists in your local workspace database.`
            : 'Unable to reach the Spring Boot backend to open this project.'
        }
        badgeLabel={isNotFound ? '404 Not Found' : 'Backend Unavailable'}
        badgeStatus="unavailable"
        icon={AlertCircle}
        action={{ label: 'Back to Projects', to: '/projects' }}
      >
        <EmptyState
          icon={FolderKanban}
          title={isNotFound ? 'Project does not exist' : 'Unable to load project workspace'}
          description={projectError || 'Verify the project exists or start the Spring Boot server.'}
          action={{ label: 'Select a Project in Studio', to: '/studio' }}
        />
      </PlaceholderPage>
    )
  }

  return (
    <div className="space-y-5">
      <StudioProjectHeader
        project={project}
        allProjects={allProjects}
        onSelectProject={(nextId) => navigate(`/studio/${nextId}`)}
      />

      <ProductionWorkflowBar
        status={project.status}
        saving={stageSaving}
        error={stageError}
        onSelectStage={changeProjectStage}
      />

      <div
        role="tablist"
        aria-label="Studio Workspace Views"
        className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hairline p-2"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'script'}
            onClick={() => handleSelectView('script')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
              activeView === 'script'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-white'
            }`}
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Script Editor</span>
            <span
              className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                activeView === 'script'
                  ? 'bg-white/20 text-white'
                  : 'surface-subtle text-zinc-500 dark:text-zinc-400'
              }`}
            >
              {scripts.length}
            </span>
            {hasUnsavedChanges && (
              <span
                title="Unsaved script changes"
                className="h-1.5 w-1.5 rounded-full bg-amber-400"
                aria-hidden="true"
              />
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'package'}
            onClick={() => handleSelectView('package')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
              activeView === 'package'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-white'
            }`}
          >
            <Package className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Video Package</span>
            <span
              className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                activeView === 'package'
                  ? 'bg-white/20 text-white'
                  : 'surface-subtle text-zinc-500 dark:text-zinc-400'
              }`}
            >
              {packageWorkspace.loading
                ? '...'
                : packageWorkspace.savedPackage?.exists
                  ? `v${packageWorkspace.savedPackage.version}`
                  : 'Empty'}
            </span>
            {packageWorkspace.hasUnsavedChanges && (
              <span
                title="Unsaved Video Package changes"
                className="h-1.5 w-1.5 rounded-full bg-amber-400"
                aria-hidden="true"
              />
            )}
          </button>
        </div>

        <p className="hidden px-2 text-[11px] text-zinc-500 sm:block dark:text-zinc-400">
          Switching tabs preserves unsaved work across both Script Editor and Video Package.
        </p>
      </div>

      {activeView === 'script' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-4 xl:col-span-3">
            <ScriptListPanel
              scripts={scripts}
              activeScriptId={activeScriptId}
              isCreatingNew={isCreatingNew}
              isDirty={isDirty}
              onSelectScript={handleRequestSelectScript}
              onNewScript={handleRequestNewScript}
            />
          </div>

          <div className="lg:col-span-8 xl:col-span-9">
            <ScriptEditorPanel
              isEditingScript={isEditingScript}
              isCreatingNew={isCreatingNew}
              draft={draft}
              savedSnapshot={savedSnapshot}
              isDirty={isDirty}
              saveStatus={saveStatus}
              saveError={saveError}
              deleting={deleting}
              deleteError={deleteError}
              aiStatus={aiStatus}
              aiLoadingBySection={aiLoadingBySection}
              aiPreviewsBySection={aiPreviewsBySection}
              aiErrorsBySection={aiErrorsBySection}
              onRunAiAction={runAiAction}
              onAcceptAiPreview={acceptPreview}
              onCancelAiPreview={cancelPreview}
              onFieldChange={updateDraftField}
              onManualSave={() => saveScript({ manual: true })}
              onCreateFirstScript={handleRequestNewScript}
              onRequestDelete={() => setDeleteDialogOpen(true)}
              onReloadLatest={reloadActiveScript}
            />
          </div>
        </div>
      ) : (
        <VideoPackageEditorPanel
          projectId={projectId}
          projectScripts={scripts}
          loading={packageWorkspace.loading}
          savedPackage={packageWorkspace.savedPackage}
          loadError={packageWorkspace.loadError}
          draft={packageWorkspace.draft}
          dirtyFields={packageWorkspace.dirtyFields}
          hasUnsavedChanges={packageWorkspace.hasUnsavedChanges}
          isInitialAuthoring={packageWorkspace.isInitialAuthoring}
          saving={packageWorkspace.saving}
          saveStatus={packageWorkspace.saveStatus}
          saveError={packageWorkspace.saveError}
          conflictInfo={packageWorkspace.conflictInfo}
          lastSavedMessage={packageWorkspace.lastSavedMessage}
          onStartAuthoring={packageWorkspace.startAuthoringInitialPackage}
          onCreateBlankPackage={packageWorkspace.createBlankPackage}
          onFieldChange={packageWorkspace.updateField}
          onDiscardChanges={packageWorkspace.discardChanges}
          onSavePackage={packageWorkspace.savePackage}
          onSaveFields={packageWorkspace.saveFields}
          onReloadPackage={packageWorkspace.reloadPackage}
          onOpenLinkedScript={handleOpenLinkedScript}
        />
      )}

      <StudioConfirmDialog
        open={Boolean(pendingScriptAction)}
        variant="warning"
        busy={resolvingDialog}
        title="Unsaved script changes"
        description="You have unsaved changes in the active script. Save your edits before switching, or discard them."
        confirmLabel={resolvingDialog ? 'Saving...' : 'Save & Switch'}
        secondaryLabel="Discard Changes"
        cancelLabel="Stay on Script"
        onConfirm={() => handleResolvePendingScript(true)}
        onSecondary={() => handleResolvePendingScript(false)}
        onCancel={() => setPendingScriptAction(null)}
      />

      <StudioConfirmDialog
        open={blocker.state === 'blocked'}
        variant="warning"
        busy={resolvingDialog}
        title={
          hasUnsavedChanges && packageWorkspace.hasUnsavedChanges
            ? 'Unsaved script & Video Package changes'
            : packageWorkspace.hasUnsavedChanges
              ? 'Unsaved Video Package changes before leaving'
              : 'Unsaved changes before leaving'
        }
        description={
          hasUnsavedChanges && packageWorkspace.hasUnsavedChanges
            ? 'Both Script Editor and Video Package have unsaved changes. Save your edits before navigating away, or discard them.'
            : packageWorkspace.hasUnsavedChanges
              ? 'You have unsaved Video Package edits. Save your changes before leaving, or discard them.'
              : 'You have unsaved script changes. Save your work before navigating away, or discard changes.'
        }
        confirmLabel={resolvingDialog ? 'Saving...' : 'Save & Leave'}
        secondaryLabel="Discard & Leave"
        cancelLabel="Stay in Studio"
        onConfirm={() => handleResolveRouteBlocker(true)}
        onSecondary={() => handleResolveRouteBlocker(false)}
        onCancel={() => blocker.reset()}
      />

      <StudioConfirmDialog
        open={deleteDialogOpen}
        variant="danger"
        busy={deleting}
        title="Delete script?"
        description={`"${savedSnapshot?.title ?? 'This script'}" will be permanently deleted from the project database.`}
        confirmLabel={deleting ? 'Deleting...' : 'Delete Script'}
        cancelLabel="Cancel"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteDialogOpen(false)}
      />
    </div>
  )
}

export default function StudioPage() {
  const { projectId } = useParams()
  const [searchParams] = useSearchParams()
  const legacyProjectId = searchParams.get('projectId')
  const initialScriptId = searchParams.get('scriptId')

  if (!projectId && legacyProjectId) {
    return <Navigate to={`/studio/${legacyProjectId}`} replace />
  }

  if (!projectId) {
    return <StudioProjectSelector />
  }

  return (
    <StudioProjectWorkspace
      key={`${projectId}:${initialScriptId ?? ''}`}
      projectId={projectId}
      initialScriptId={initialScriptId}
    />
  )
}
