import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  Bot,
  Clapperboard,
  FileText,
  Plus,
  RefreshCw,
} from 'lucide-react'
import EmptyState from '../../components/EmptyState'
import PerformanceChart from '../../components/PerformanceChart'
import ProjectsTable from '../../components/ProjectsTable'
import QuickActionCard from '../../components/QuickActionCard'
import StatusBadge from '../../components/StatusBadge'
import WorkspaceStatsGrid from '../../components/WorkspaceStatsGrid'
import { useApiHealth } from '../../hooks/useApiHealth'
import { useDashboardOverview } from '../../hooks/useDashboardOverview'

export default function DashboardPage() {
  const { data, loading, error, reload } = useDashboardOverview()
  const { status: healthStatus, loading: healthLoading } = useApiHealth()

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 border-b border-hairline pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <StatusBadge status="IDEA" label="Local Workspace" />
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              Data reflects saved local workspace records. Authentication &amp; YouTube
              sync are not connected yet.
            </span>
          </div>

          <h2 className="text-2xl font-semibold tracking-tight text-zinc-950 sm:text-[28px] dark:text-zinc-50">
            Good morning, Creator.
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            Create video projects, track production stages in your database, and
            monitor workspace readiness across upcoming integrations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/projects"
            className="inline-flex items-center gap-2 rounded-lg border border-hairline surface-card px-3.5 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none dark:text-zinc-200 dark:hover:bg-white/[0.06]"
          >
            <span>Browse Projects</span>
          </Link>
          <Link
            to="/projects?create=true"
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-500 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:outline-none dark:ring-offset-zinc-950"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Create New Video</span>
          </Link>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="surface-card flex flex-col gap-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.06] px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
              aria-hidden="true"
            />
            <div className="text-xs">
              <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                Backend unavailable
              </p>
              <p className="mt-0.5 text-zinc-600 dark:text-zinc-300">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={reload}
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-hairline bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 transition-colors hover:bg-zinc-100 sm:self-auto dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      <section aria-label="Workspace overview statistics">
        <WorkspaceStatsGrid data={data} loading={loading} error={error} />
      </section>

      <section aria-label="Quick actions" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-zinc-500 dark:text-zinc-400">
            Quick Actions
          </h2>
          <span className="text-xs text-zinc-400 dark:text-zinc-500">
            Navigate directly to workspace modules
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <QuickActionCard
            title="Create New Video"
            description="Add a real video project to your local workspace database and track its progress."
            to="/projects?create=true"
            icon={Clapperboard}
            accent="indigo"
            tag="Projects"
          />
          <QuickActionCard
            title="Generate Script"
            description="Open AI Video Studio to select a project and write structured scripts."
            to="/studio"
            icon={FileText}
            accent="emerald"
            tag="Studio"
          />
          <QuickActionCard
            title="Explore AI Agents"
            description="Inspect planned server-side agent orchestration architecture."
            to="/agents"
            icon={Bot}
            accent="indigo"
            tag="Agents"
          />
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <PerformanceChart
            data={data?.weeklyAnalytics ?? []}
            available={Boolean(data?.analyticsAvailable)}
            loading={loading}
            error={error}
            onRetry={reload}
          />
        </div>

        <section
          aria-label="AI Agent Activity"
          className="surface-card card-elevation flex flex-col justify-between rounded-xl border border-hairline xl:col-span-4"
        >
          <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-100">
                AI Agent Activity
              </h2>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Persisted execution history
              </p>
            </div>
            <StatusBadge
              status={
                error
                  ? 'unavailable'
                  : data?.agentExecutionAvailable
                    ? 'live'
                    : 'disconnected'
              }
              label={
                error
                  ? 'Unavailable'
                  : data?.agentExecutionAvailable
                    ? 'Connected'
                    : 'Not Connected'
              }
            />
          </div>

          <div className="flex flex-1 flex-col justify-center p-5">
            {loading ? (
              <div className="h-44 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-900" />
            ) : error ? (
              <EmptyState
                icon={AlertCircle}
                badgeLabel="Backend Unavailable"
                badgeStatus="unavailable"
                title="Unable to check agent activity"
                description={error}
                onAction={reload}
                actionLabel="Retry"
              />
            ) : (
              <EmptyState
                icon={Bot}
                title="No AI agent executions"
                description="AI agent orchestration is not connected yet. Real execution logs will appear here once server-side agents run."
                action={{ label: 'View AI Agents roadmap', to: '/agents' }}
              />
            )}
          </div>

          <div className="flex items-center justify-between border-t border-hairline px-5 py-3 text-xs">
            <span className="text-zinc-500 dark:text-zinc-400">
              Spring Boot API
            </span>
            <StatusBadge
              status={healthStatus === 'UP' ? 'live' : 'unavailable'}
              label={
                healthLoading
                  ? 'Checking...'
                  : healthStatus === 'UP'
                    ? 'Online (UP)'
                    : 'Offline'
              }
            />
          </div>
        </section>
      </section>

      <ProjectsTable
        projects={data?.recentProjects ?? []}
        loading={loading}
        error={error}
        onRetry={reload}
        emptyTitle="No projects yet"
        emptyDescription="Create your first project to track its video production lifecycle in the local workspace database."
        emptyAction={{ label: 'Create first project', to: '/projects?create=true' }}
        headerAction={
          <Link
            to="/projects"
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-hairline surface-subtle px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:text-zinc-950 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none sm:self-auto dark:text-zinc-300 dark:hover:text-white"
          >
            <span>Manage projects</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        }
      />
    </div>
  )
}
