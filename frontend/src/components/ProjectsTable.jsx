import { Link } from 'react-router-dom'
import { AlertCircle, ArrowUpRight, FolderKanban, Trash2 } from 'lucide-react'
import {
  PROJECT_STATUS_OPTIONS,
  formatServerTimestamp,
} from '../constants/pipelineStages'
import EmptyState from './EmptyState'
import StatusBadge from './StatusBadge'

export default function ProjectsTable({
  projects = [],
  loading = false,
  error = null,
  onRetry,
  onStatusChange,
  onDelete,
  busyProjectId = null,
  title = 'Recent Projects',
  subtitle = 'Projects saved in your local CreatorOS workspace database.',
  headerAction,
  emptyTitle = 'No projects yet',
  emptyDescription = 'Create a video project to track its lifecycle from idea to publishing.',
  emptyAction = { label: 'Create Project', to: '/projects' },
}) {
  return (
    <section
      aria-label={title}
      className="surface-card card-elevation overflow-hidden rounded-xl border border-hairline"
    >
      <div className="flex flex-col gap-3 border-b border-hairline px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-100">
              {title}
            </h2>
            <StatusBadge status="IDEA" label="Local Workspace DB" />
          </div>
          {subtitle && (
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {subtitle}
            </p>
          )}
        </div>

        {headerAction}
      </div>

      {loading ? (
        <div className="space-y-3 p-5">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-12 w-full animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-900"
            />
          ))}
        </div>
      ) : error ? (
        <div className="p-5">
          <EmptyState
            icon={AlertCircle}
            badgeLabel="API Unavailable"
            badgeStatus="unavailable"
            title="Unable to load saved projects"
            description={error}
            onAction={onRetry}
            actionLabel={onRetry ? 'Retry' : undefined}
          />
        </div>
      ) : projects.length === 0 ? (
        <div className="p-5">
          <EmptyState
            icon={FolderKanban}
            title={emptyTitle}
            description={emptyDescription}
            action={emptyAction}
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-hairline surface-subtle text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                <th scope="col" className="px-5 py-3">
                  Project Title
                </th>
                <th scope="col" className="px-4 py-3">
                  Category
                </th>
                <th scope="col" className="px-4 py-3">
                  Last Updated
                </th>
                <th scope="col" className="px-4 py-3">
                  Status
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/70 dark:divide-white/[0.06]">
              {projects.map((project) => {
                const isBusy = busyProjectId === project.id
                return (
                  <tr
                    key={project.id}
                    className="transition-colors hover:bg-zinc-50/90 dark:hover:bg-white/[0.025]"
                  >
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-zinc-900 dark:text-zinc-100">
                        {project.title}
                      </p>
                      {(project.format || project.notes) && (
                        <p className="mt-0.5 line-clamp-1 max-w-md text-xs text-zinc-500 dark:text-zinc-400">
                          {project.format || project.notes}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-3.5 text-xs font-medium text-zinc-600 dark:text-zinc-300">
                      {project.category}
                    </td>

                    <td className="px-4 py-3.5 text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                      {formatServerTimestamp(project.updatedAt)}
                    </td>

                    <td className="px-4 py-3.5">
                      {onStatusChange ? (
                        <select
                          aria-label={`Change status for ${project.title}`}
                          value={project.status}
                          disabled={isBusy}
                          onChange={(event) =>
                            onStatusChange(project.id, event.target.value)
                          }
                          className="rounded-lg border border-hairline surface-subtle px-2.5 py-1 text-xs font-medium text-zinc-800 transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none disabled:opacity-50 dark:bg-zinc-900 dark:text-zinc-200"
                        >
                          {PROJECT_STATUS_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <StatusBadge status={project.status} />
                      )}
                    </td>

                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <Link
                          to={`/studio/${project.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-hairline surface-subtle px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-indigo-500/40 hover:text-indigo-600 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none dark:text-zinc-300 dark:hover:border-indigo-400/40 dark:hover:text-indigo-300"
                        >
                          <span>Open Studio</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>

                        {onDelete && (
                          <button
                            type="button"
                            disabled={isBusy}
                            aria-label={`Delete ${project.title}`}
                            title="Delete project"
                            onClick={() => onDelete(project)}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-hairline surface-subtle text-zinc-500 transition-colors hover:border-red-500/40 hover:text-red-600 focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:outline-none disabled:opacity-50 dark:text-zinc-400 dark:hover:border-red-400/40 dark:hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
