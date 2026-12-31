import { Link } from 'react-router-dom'
import { ArrowLeft, Bot, Calendar, Clock, FolderKanban } from 'lucide-react'
import StatusBadge from '../../../components/StatusBadge'
import { formatServerTimestamp } from '../../../constants/pipelineStages'

export default function StudioProjectHeader({
  project,
  allProjects = [],
  onSelectProject,
}) {
  return (
    <section className="surface-card card-elevation rounded-xl border border-hairline p-5 sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/projects"
              className="inline-flex items-center gap-1.5 rounded-md border border-hairline surface-subtle px-2.5 py-1 text-xs font-medium text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Projects</span>
            </Link>
            <StatusBadge status={project.status} />
            <span className="rounded-md border border-hairline surface-subtle px-2 py-0.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              Local Workspace
            </span>
          </div>

          <h2 className="text-xl font-semibold tracking-tight text-zinc-950 sm:text-2xl dark:text-zinc-50">
            {project.title}
          </h2>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700 dark:text-zinc-300">
              <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{project.category}</span>
              {project.format ? <span>• {project.format}</span> : null}
            </span>

            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Created {formatServerTimestamp(project.createdAt)}</span>
            </span>

            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Updated {formatServerTimestamp(project.updatedAt)}</span>
            </span>
          </div>

          {project.notes && (
            <p className="max-w-3xl text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
              {project.notes}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <Link
            to={`/agents?projectId=${project.id}`}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-2 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-500/15 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none dark:text-indigo-300"
          >
            <Bot className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Launch AI Agents</span>
          </Link>

          {allProjects.length > 1 && (
            <div className="shrink-0">
              <label
                htmlFor="studio-project-switcher"
                className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
              >
                Switch Project
              </label>
              <select
                id="studio-project-switcher"
                value={String(project.id)}
                onChange={(event) => onSelectProject(event.target.value)}
                className="w-full min-w-[220px] rounded-lg border border-hairline surface-subtle px-3 py-2 text-xs font-medium text-zinc-800 focus:border-indigo-500 focus:outline-none dark:bg-zinc-900 dark:text-zinc-100"
              >
                {allProjects.map((item) => (
                  <option key={item.id} value={String(item.id)}>
                    {item.title}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
