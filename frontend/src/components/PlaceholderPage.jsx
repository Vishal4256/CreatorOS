import { Link } from 'react-router-dom'
import { Info } from 'lucide-react'
import StatusBadge from './StatusBadge'

export default function PlaceholderPage({
  title,
  description,
  badgeLabel = 'Milestone 1 Placeholder',
  badgeStatus = 'disconnected',
  icon: Icon,
  noticeTitle,
  noticeDescription,
  plannedItems = [],
  action,
  children,
}) {
  return (
    <div className="space-y-6">
      <section className="surface-card card-elevation rounded-xl border border-hairline p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            {Icon && (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-indigo-500/20 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                  {title}
                </h2>
                <StatusBadge status={badgeStatus} label={badgeLabel} />
              </div>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                {description}
              </p>
            </div>
          </div>

          {action && (
            <Link
              to={action.to}
              className="inline-flex shrink-0 items-center justify-center rounded-lg border border-hairline surface-subtle px-3.5 py-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-zinc-200/70 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none dark:text-zinc-200 dark:hover:bg-white/[0.08]"
            >
              {action.label}
            </Link>
          )}
        </div>

        {(noticeTitle || noticeDescription) && (
          <div className="mt-5 flex items-start gap-3 rounded-lg border border-hairline surface-subtle p-4">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400"
              aria-hidden="true"
            />
            <div className="text-xs leading-relaxed">
              {noticeTitle && (
                <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                  {noticeTitle}
                </p>
              )}
              {noticeDescription && (
                <p className="mt-0.5 text-zinc-600 dark:text-zinc-400">
                  {noticeDescription}
                </p>
              )}
            </div>
          </div>
        )}
      </section>

      {children}

      {plannedItems.length > 0 && (
        <section className="grid gap-4 md:grid-cols-3">
          {plannedItems.map((item) => (
            <div
              key={item.title}
              className="surface-card card-elevation rounded-xl border border-hairline p-5"
            >
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                {item.eyebrow ?? 'Planned Capability'}
              </p>
              <h3 className="mt-2 text-sm font-semibold text-zinc-950 dark:text-zinc-100">
                {item.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                {item.description}
              </p>
            </div>
          ))}
        </section>
      )}
    </div>
  )
}
