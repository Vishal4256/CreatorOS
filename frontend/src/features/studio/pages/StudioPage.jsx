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
  FolderKanban,
  Plus,
} from 'lucide-react'
import EmptyState from '../../../components/EmptyState'
import PlaceholderPage from '../../../components/PlaceholderPage'
import StatusBadge from '../../../components/StatusBadge'
import { formatServerTimestamp } from '../../../constants/pipelineStages'
import { useProjects } from '../../../hooks/useProjects'
import ProductionWorkflowBar from '../components/ProductionWorkflowBar'
import ScriptEditorPanel from '../components/ScriptEditorPanel'
import ScriptListPanel from '../components/ScriptListPanel'
import StudioConfirmDialog from '../components/StudioConfirmDialog'
import StudioProjectHeader from '../components/StudioProjectHeader'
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
      noticeTitle="Real project-specific studio workspace"
      noticeDescription="Scripts and production stages are persisted per project in the Spring Boot H2 database. AI generation (Gemini/Claude) is deferred to Milestone 3."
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

function StudioProjectWorkspace({ projectId }) {
  const navigate = useNavigate()
  const { projects: allProjects } = useProjects('ALL')
  const {
    loading,
    project,
    projectError,
    projectErrorStatus,
    scripts,
    activeScriptId,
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
  } = useStudioWorkspace(projectId)

  const [pendingScriptAction, setPendingScriptAction] = useState(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [resolvingDialog, setResolvingDialog] = useState(false)

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      hasUnsavedChanges && currentLocation.pathname !== nextLocation.pathname,
  )

  useEffect(() => {
    if (!hasUnsavedChanges) return undefined

    function handleBeforeUnload(event) {
      event.preventDefault()
      event.returnValue = ''
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [hasUnsavedChanges])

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
      const ok = await saveScript({ manual: true })
      setResolvingDialog(false)
      if (!ok) {
        blocker.reset()
        return
      }
    }

    blocker.proceed()
  }

  async function handleConfirmDelete() {
    const ok = await deleteActiveScript()
    if (ok) {
      setDeleteDialogOpen(false)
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
            onFieldChange={updateDraftField}
            onManualSave={() => saveScript({ manual: true })}
            onCreateFirstScript={handleRequestNewScript}
            onRequestDelete={() => setDeleteDialogOpen(true)}
            onReloadLatest={reloadActiveScript}
          />
        </div>
      </div>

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
        title="Unsaved changes before leaving"
        description="You have unsaved script changes. Save your work before navigating away, or discard changes."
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

  if (!projectId && legacyProjectId) {
    return <Navigate to={`/studio/${legacyProjectId}`} replace />
  }

  if (!projectId) {
    return <StudioProjectSelector />
  }

  return <StudioProjectWorkspace key={projectId} projectId={projectId} />
}
