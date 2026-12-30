import { Link } from 'react-router-dom'
import StatusBadge from './StatusBadge'

export default function EmptyState({
  icon: Icon,
  title,
  description,
  badgeLabel,
  badgeStatus = 'disconnected',
  action,
  onAction,
  actionLabel,
  className = '',
}) {
  return (
    <div
      className={`rounded-xl border border-dashed border-zinc-300 surface-subtle p-6 text-center dark:border-zinc-700/80 ${className}`}
    >
      {Icon && (
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-hairline bg-white text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      )}

      {badgeLabel && (
        <div className="mt-3 flex justify-center">
          <StatusBadge status={badgeStatus} label={badgeLabel} />
        </div>
      )}

      <h3 className="mt-3 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
        {title}
      </h3>
      {description && (
        <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
          {description}
        </p>
      )}

      {action && (
        <Link
          to={action.to}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-800 transition-colors hover:border-indigo-500/40 hover:text-indigo-600 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-indigo-400/40 dark:hover:text-indigo-300"
        >
          {action.label}
        </Link>
      )}

      {onAction && actionLabel && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-800 transition-colors hover:border-indigo-500/40 hover:text-indigo-600 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-indigo-400/40 dark:hover:text-indigo-300"
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}
