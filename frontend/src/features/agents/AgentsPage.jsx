import { AlertCircle, Bot, FileText, Package, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'
import EmptyState from '../../components/EmptyState'
import StatusBadge from '../../components/StatusBadge'
import AgentArtifactsPanel from './components/AgentArtifactsPanel'
import AgentCatalogGrid from './components/AgentCatalogGrid'
import AgentRunHistoryList from './components/AgentRunHistoryList'
import AgentRunLauncher from './components/AgentRunLauncher'
import AgentRunTimeline from './components/AgentRunTimeline'
import { useAgentWorkspace } from './hooks/useAgentWorkspace'

export default function AgentsPage() {
  const {
    projects,
    projectsLoading,
    projectsError,
    reloadProjects,
    selectedProjectId,
    selectProject,
    projectScripts,
    catalog,
    catalogLoading,
    catalogError,
    reloadCatalog,
    runs,
    runsLoading,
    runsError,
    reloadRuns,
    activeRunId,
    activeRun,
    activeRunLoading,
    activeRunError,
    selectRun,
    streamStatus,
    launching,
    launchError,
    startRun,
    cancelling,
    cancelError,
    cancelActiveRun,
    promoting,
    promoteError,
    promoteScriptToStudio,
    projectPackage,
    packageLoading,
    packageError,
    reloadProjectPackage,
    savingPackage,
    packageSaveError,
    packageSaveConflict,
    packageSaveSuccess,
    saveDeliverablesToPackage,
  } = useAgentWorkspace()

  return (
    <div className="space-y-6">
      <section className="surface-card card-elevation flex flex-col gap-4 rounded-xl border border-hairline p-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-500/25 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <Bot className="h-4 w-4" aria-hidden="true" />
            </span>
            <h1 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              AI Agent Orchestration
            </h1>
            <StatusBadge
              status={
                catalogError
                  ? 'unavailable'
                  : catalog?.executionAvailable
                    ? 'READY'
                    : 'UNCONFIGURED'
              }
              label={
                catalogError
                  ? 'Unavailable'
                  : catalog?.executionAvailable
                    ? '8 Agents Connected'
                    : 'API Key Required'
              }
            />
          </div>
          <p className="max-w-3xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            Coordinate Manager, Research, Idea, Script, Hook, Title, SEO, and Thumbnail
            agents on any saved project. Every run persists asynchronously via Spring Boot
            so you can selectively review and approve scripts or Video Package deliverables.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          {selectedProjectId && (
            <>
              <Link
                to={`/studio/${selectedProjectId}`}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-hairline surface-subtle px-3 py-2 text-xs font-medium text-zinc-700 transition-colors hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Script Editor</span>
              </Link>
              <Link
                to={`/studio/${selectedProjectId}?tab=package`}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-500/15 dark:text-indigo-300"
              >
                <Package className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Video Package</span>
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              reloadCatalog()
              reloadProjects()
              reloadRuns()
            }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-hairline surface-subtle px-3 py-2 text-xs font-medium text-zinc-700 transition-colors hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sync Status</span>
          </button>
        </div>
      </section>

      {(catalogError || projectsError) && (
        <div
          role="alert"
          className="surface-card flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.06] px-5 py-4 text-xs"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold text-zinc-900 dark:text-zinc-100">
              Unable to reach backend orchestration APIs
            </p>
            <p className="mt-0.5 text-zinc-600 dark:text-zinc-300">
              {catalogError || projectsError}
            </p>
          </div>
        </div>
      )}

      {!catalogLoading && catalog && (
        <AgentCatalogGrid catalog={catalog} activeRun={activeRun} />
      )}

      <AgentRunLauncher
        projects={projects}
        projectsLoading={projectsLoading}
        selectedProjectId={selectedProjectId}
        onSelectProject={selectProject}
        projectScripts={projectScripts}
        catalog={catalog}
        runs={runs}
        launching={launching}
        launchError={launchError}
        onLaunch={startRun}
      />

      {selectedProjectId && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="xl:col-span-4">
            <AgentRunHistoryList
              runs={runs}
              workflows={catalog?.workflows ?? []}
              loading={runsLoading}
              error={runsError}
              activeRunId={activeRunId}
              onSelectRun={selectRun}
              onRetry={reloadRuns}
            />
          </div>

          <div className="space-y-5 xl:col-span-8">
            {activeRun || activeRunLoading || activeRunError ? (
              <>
                <AgentRunTimeline
                  run={activeRun}
                  workflows={catalog?.workflows ?? []}
                  loading={activeRunLoading}
                  error={activeRunError}
                  streamStatus={streamStatus}
                  cancelling={cancelling}
                  cancelError={cancelError}
                  onCancel={cancelActiveRun}
                />
                <AgentArtifactsPanel
                  key={activeRun?.id ?? 'none'}
                  run={activeRun}
                  projectScripts={projectScripts}
                  projectPackage={projectPackage}
                  packageLoading={packageLoading}
                  packageError={packageError}
                  promoting={promoting}
                  promoteError={promoteError}
                  onPromoteScript={promoteScriptToStudio}
                  savingPackage={savingPackage}
                  packageSaveError={packageSaveError}
                  packageSaveConflict={packageSaveConflict}
                  packageSaveSuccess={packageSaveSuccess}
                  onSaveToPackage={saveDeliverablesToPackage}
                  onReloadPackage={reloadProjectPackage}
                />
              </>
            ) : (
              <section className="surface-card card-elevation rounded-xl border border-hairline p-6">
                <EmptyState
                  icon={Bot}
                  title="Select or launch an agent run"
                  description="Choose a saved execution from history or start any orchestrated workflow to inspect live step timelines and packaging deliverables."
                />
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
