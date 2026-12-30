import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import StatusBadge from './StatusBadge'

export default function ProjectsTable({
  projects = [],
  title = 'Recent Projects',
  subtitle = 'Sample video pipeline queue — clearly labelled demonstration data.',
  headerAction,
  badgeLabel = 'Demo Preview Data',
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
            <StatusBadge status="demo" label={badgeLabel} />
          </div>
          {subtitle && (
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {subtitle}
            </p>
          )}
        </div>

        {headerAction}
      </div>

      {projects.length === 0 ? (
        <div className="px-5 py-10 text-center text-xs text-zinc-500 dark:text-zinc-400">
          No demonstration projects match the selected filter.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-hairline surface-subtle text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                <th scope="col" className="px-5 py-3">
                  Project Title
                </th>
                <th scope="col" className="px-4 py-3">
                  Video Category
                </th>
                <th scope="col" className="px-4 py-3">
                  Last Updated
                </th>
                <th scope="col" className="px-4 py-3">
                  Status
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/70 dark:divide-white/[0.06]">
              {projects.map((project) => (
                <tr
                  key={project.id}
                  className="transition-colors hover:bg-zinc-50/90 dark:hover:bg-white/[0.025]"
                >
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-zinc-900 dark:text-zinc-100">
                      {project.title}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                      {project.format}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-xs font-medium text-zinc-600 dark:text-zinc-300">
                    {project.category}
                  </td>
                  <td className="px-4 py-3.5 text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                    {project.lastUpdated}
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={project.status} />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Link
                      to={project.to}
                      className="inline-flex items-center gap-1 rounded-lg border border-hairline surface-subtle px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-indigo-500/40 hover:text-indigo-600 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none dark:text-zinc-300 dark:hover:border-indigo-400/40 dark:hover:text-indigo-300"
                    >
                      <span>{project.actionLabel}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
