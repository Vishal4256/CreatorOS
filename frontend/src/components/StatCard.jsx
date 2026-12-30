import StatusBadge from './StatusBadge'

const ACCENT_ICON_CLASSES = {
  indigo:
    'border-indigo-500/20 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
  emerald:
    'border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  muted:
    'border-zinc-300/80 bg-zinc-100 text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-400',
}

export default function StatCard({
  label,
  value,
  caption,
  icon: Icon,
  accent = 'indigo',
  loading = false,
  unavailable = false,
  statusLabel,
  statusVariant = 'disconnected',
}) {
  const iconTone = unavailable
    ? ACCENT_ICON_CLASSES.muted
    : (ACCENT_ICON_CLASSES[accent] ?? ACCENT_ICON_CLASSES.indigo)

  return (
    <article className="surface-card card-elevation group relative flex flex-col justify-between rounded-xl border border-hairline p-5 transition-all duration-150 hover:border-zinc-300 dark:hover:border-white/[0.15]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium tracking-wide text-zinc-500 dark:text-zinc-400">
            {label}
          </p>

          {loading ? (
            <div
              aria-label={`Loading ${label}`}
              className="mt-3 h-7 w-24 animate-pulse rounded-md bg-zinc-200 dark:bg-zinc-800"
            />
          ) : unavailable ? (
            <p className="mt-2.5 text-lg font-semibold tracking-tight text-zinc-500 sm:text-xl dark:text-zinc-400">
              Unavailable
            </p>
          ) : (
            <p className="mt-2.5 text-2xl font-semibold tracking-tight tabular-nums text-zinc-950 sm:text-[28px] dark:text-zinc-50">
              {value}
            </p>
          )}
        </div>

        {Icon && (
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${iconTone}`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-hairline pt-3 text-xs">
        <span className="truncate text-zinc-500 dark:text-zinc-400">
          {loading ? 'Loading workspace record...' : caption}
        </span>
        {!loading && statusLabel && (
          <StatusBadge status={statusVariant} label={statusLabel} />
        )}
      </div>
    </article>
  )
}
