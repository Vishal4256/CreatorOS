import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

const ACCENT_STYLES = {
  indigo:
    'border-indigo-500/20 bg-indigo-500/10 text-indigo-600 group-hover:bg-indigo-500/15 dark:text-indigo-400',
  emerald:
    'border-emerald-500/20 bg-emerald-500/10 text-emerald-600 group-hover:bg-emerald-500/15 dark:text-emerald-400',
}

export default function QuickActionCard({
  title,
  description,
  to,
  icon: Icon,
  accent = 'indigo',
  tag,
}) {
  return (
    <Link
      to={to}
      className="surface-card card-elevation group flex items-start justify-between gap-4 rounded-xl border border-hairline p-4.5 transition-all duration-150 hover:-translate-y-0.5 hover:border-indigo-500/40 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none dark:hover:border-indigo-400/40"
    >
      <div className="flex min-w-0 items-start gap-3.5">
        {Icon && (
          <div
            className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors ${
              ACCENT_STYLES[accent] ?? ACCENT_STYLES.indigo
            }`}
          >
            <Icon className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
        )}

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-100">
              {title}
            </h3>
            {tag && (
              <span className="rounded-md border border-hairline surface-subtle px-1.5 py-0.5 text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                {tag}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
            {description}
          </p>
        </div>
      </div>

      <ArrowRight
        className="mt-1 h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-indigo-500 dark:text-zinc-500 dark:group-hover:text-indigo-400"
        aria-hidden="true"
      />
    </Link>
  )
}
