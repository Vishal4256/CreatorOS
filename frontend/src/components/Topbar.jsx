import { Link, useLocation } from 'react-router-dom'
import { Activity, Menu, Moon, Sun, User } from 'lucide-react'
import { ROUTE_TITLES } from '../app/navigation'
import { useApiHealth } from '../hooks/useApiHealth'
import { useTheme } from '../hooks/useTheme'

export default function Topbar({ mobileOpen, onOpenMobile }) {
  const { pathname } = useLocation()
  const { status, loading } = useApiHealth()
  const { isDark, toggleTheme } = useTheme()

  const matchedKey =
    pathname.startsWith('/studio/') ? '/studio' : pathname

  const currentRoute = ROUTE_TITLES[matchedKey] ?? {
    title: 'CreatorOS',
    subtitle: 'Workspace',
  }

  const healthMeta =
    status === 'UP'
      ? {
          badge:
            'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
          dot: 'bg-emerald-500',
          label: 'Backend: UP',
          title: 'Spring Boot /actuator/health is reachable and UP',
        }
      : loading
        ? {
            badge:
              'border-zinc-300 bg-zinc-100 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-300',
            dot: 'bg-zinc-400 animate-pulse',
            label: 'Backend: Checking',
            title: 'Checking live Spring Boot /actuator/health endpoint',
          }
        : {
            badge:
              'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
            dot: 'bg-amber-500',
            label: 'Backend: Offline',
            title: 'Spring Boot server on port 8080 is not currently running',
          }

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-hairline bg-white/85 px-4 backdrop-blur-md transition-colors sm:px-6 lg:px-8 dark:bg-[#0c0d11]/85">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Open navigation menu"
          aria-expanded={mobileOpen}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-hairline bg-zinc-50 text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none lg:hidden dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:bg-white/[0.07] dark:hover:text-white"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex min-w-0 items-center gap-2 text-sm">
          <span className="hidden text-zinc-400 sm:inline dark:text-zinc-500">
            CreatorOS
          </span>
          <span
            aria-hidden="true"
            className="hidden text-zinc-300 sm:inline dark:text-zinc-700"
          >
            /
          </span>
          <h1 className="truncate font-medium tracking-tight text-zinc-900 dark:text-zinc-100">
            {currentRoute.title}
          </h1>
          <span className="hidden rounded-md border border-hairline surface-subtle px-2 py-0.5 text-[11px] font-medium text-zinc-500 md:inline-block dark:text-zinc-400">
            {currentRoute.subtitle}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <div
          title={healthMeta.title}
          className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-medium ${healthMeta.badge}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${healthMeta.dot}`} />
          <Activity className="hidden h-3.5 w-3.5 sm:inline" aria-hidden="true" />
          <span className="tabular-nums">{healthMeta.label}</span>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-zinc-50 text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:bg-white/[0.08] dark:hover:text-white"
        >
          {isDark ? (
            <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
          ) : (
            <Moon className="h-4 w-4 text-indigo-600" aria-hidden="true" />
          )}
        </button>

        <Link
          to="/auth"
          title="Account & workspace auth (placeholder)"
          className="inline-flex items-center gap-2 rounded-lg border border-hairline bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:bg-white/[0.08] dark:hover:text-white"
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-500/15 text-[10px] font-semibold text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300">
            <User className="h-3 w-3" aria-hidden="true" />
          </span>
          <span className="hidden sm:inline">Creator</span>
        </Link>
      </div>
    </header>
  )
}
