const ACCENT_ICON_CLASSES = {
  indigo:
    'border-indigo-500/20 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
  emerald:
    'border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
}

const ACCENT_DELTA_CLASSES = {
  indigo: 'text-indigo-600 dark:text-indigo-400',
  emerald: 'text-emerald-600 dark:text-emerald-400',
}

export default function StatCard({
  label,
  value,
  caption,
  delta,
  icon: Icon,
  accent = 'indigo',
  isDemo = true,
}) {
  return (
    <article className="surface-card card-elevation group relative flex flex-col justify-between rounded-xl border border-hairline p-5 transition-all duration-150 hover:border-zinc-300 dark:hover:border-white/[0.15]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wide text-zinc-500 dark:text-zinc-400">
            {label}
          </p>
          <p className="mt-2.5 text-2xl font-semibold tracking-tight tabular-nums text-zinc-950 sm:text-[28px] dark:text-zinc-50">
            {value}
          </p>
        </div>

        {Icon && (
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
              ACCENT_ICON_CLASSES[accent] ?? ACCENT_ICON_CLASSES.indigo
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-hairline pt-3 text-xs">
        <span className="truncate text-zinc-500 dark:text-zinc-400">{caption}</span>
        <div className="flex shrink-0 items-center gap-1.5">
          {delta && (
            <span
              className={`font-medium tabular-nums ${
                ACCENT_DELTA_CLASSES[accent] ?? ACCENT_DELTA_CLASSES.indigo
              }`}
            >
              {delta}
            </span>
          )}
          {isDemo && (
            <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-zinc-500 dark:bg-white/[0.05] dark:text-zinc-400">
              Demo
            </span>
          )}
        </div>
      </div>
    </article>
  )
}
