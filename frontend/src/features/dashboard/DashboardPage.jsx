import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Bot,
  Clapperboard,
  FileText,
  Plus,
} from 'lucide-react'
import PerformanceChart from '../../components/PerformanceChart'
import ProjectsTable from '../../components/ProjectsTable'
import QuickActionCard from '../../components/QuickActionCard'
import StatCard from '../../components/StatCard'
import StatusBadge from '../../components/StatusBadge'
import {
  DEMO_NOTICE,
  DEMO_RECENT_PROJECTS,
  DEMO_STATS,
  DEMO_WEEKLY_PERFORMANCE,
} from '../../data/demoDashboardData'
import { useApiHealth } from '../../hooks/useApiHealth'

export default function DashboardPage() {
  const { status, loading } = useApiHealth()

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 border-b border-hairline pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <StatusBadge status="demo" label={DEMO_NOTICE.badge} />
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              {DEMO_NOTICE.summary}
            </span>
          </div>

          <h2 className="text-2xl font-semibold tracking-tight text-zinc-950 sm:text-[28px] dark:text-zinc-50">
            Good morning, Creator.
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            Track your YouTube production lifecycle from initial concept and script
            drafting to packaging, publishing, and weekly channel review.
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
            to="/studio"
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-500 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:outline-none dark:ring-offset-zinc-950"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Create New Video</span>
          </Link>
        </div>
      </section>

      <section aria-label="Channel overview statistics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {DEMO_STATS.map((stat) => (
            <StatCard
              key={stat.id}
              label={stat.label}
              value={stat.value}
              caption={stat.caption}
              delta={stat.delta}
              accent={stat.accent}
              icon={stat.icon}
            />
          ))}
        </div>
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
            description="Start a new video project brief and map its workflow stages in AI Video Studio."
            to="/studio"
            icon={Clapperboard}
            accent="indigo"
            tag="Studio"
          />
          <QuickActionCard
            title="Generate Script"
            description="Jump straight to the scripting stage preview to prepare hooks and outlines."
            to="/studio?stage=script"
            icon={FileText}
            accent="emerald"
            tag="Stage 3"
          />
          <QuickActionCard
            title="Explore AI Agents"
            description="Review planned multi-agent workflows and future server-side model routing."
            to="/agents"
            icon={Bot}
            accent="indigo"
            tag="Preview"
          />
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <PerformanceChart data={DEMO_WEEKLY_PERFORMANCE} />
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
                Live agent run telemetry
              </p>
            </div>
            <StatusBadge status="disconnected" label="Not Connected" />
          </div>

          <div className="flex flex-1 flex-col items-center justify-center p-5">
            <div className="w-full rounded-xl border border-dashed border-zinc-300 surface-subtle p-6 text-center dark:border-zinc-700/80">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-hairline bg-white text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
                <Bot className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-3.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                AI agent execution is not connected yet
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                No background agent runs are active. Server-side Gemini and Claude
                execution logs will stream here once orchestrated in a later milestone.
              </p>
              <Link
                to="/agents"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 transition-colors hover:border-indigo-500/40 hover:text-indigo-600 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-indigo-400/40 dark:hover:text-indigo-300"
              >
                <span>View AI Agents roadmap</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-hairline px-5 py-3 text-xs">
            <span className="text-zinc-500 dark:text-zinc-400">
              Spring Boot Gateway
            </span>
            <StatusBadge
              status={status === 'UP' ? 'live' : 'disconnected'}
              label={loading ? 'Checking...' : status === 'UP' ? 'Online (UP)' : 'Offline'}
            />
          </div>
        </section>
      </section>

      <ProjectsTable
        projects={DEMO_RECENT_PROJECTS}
        headerAction={
          <Link
            to="/projects"
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-hairline surface-subtle px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:text-zinc-950 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none sm:self-auto dark:text-zinc-300 dark:hover:text-white"
          >
            <span>View all projects</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        }
      />
    </div>
  )
}
