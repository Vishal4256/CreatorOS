import { Link } from 'react-router-dom'
import {
  Activity,
  Check,
  Lock,
  Moon,
  Palette,
  Sun,
} from 'lucide-react'
import StatusBadge from '../../components/StatusBadge'
import { useApiHealth } from '../../hooks/useApiHealth'
import { useTheme } from '../../hooks/useTheme'

const THEME_OPTIONS = [
  {
    id: 'dark',
    title: 'Dark Charcoal',
    description: 'Default low-glare studio surface with subtle borders.',
    icon: Moon,
    previewClass: 'bg-[#09090b] border-zinc-800',
    cardClass: 'bg-[#111217] border-zinc-800',
    barClass: 'bg-indigo-500',
  },
  {
    id: 'light',
    title: 'Clean Light',
    description: 'High-contrast daylight workspace for bright environments.',
    icon: Sun,
    previewClass: 'bg-slate-50 border-zinc-200',
    cardClass: 'bg-white border-zinc-200',
    barClass: 'bg-indigo-600',
  },
]

export default function SettingsPage() {
  const { theme, setTheme, toggleTheme } = useTheme()
  const { status, loading, error } = useApiHealth()

  return (
    <div className="space-y-6">
      <section className="surface-card card-elevation rounded-xl border border-hairline p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              Settings
            </h2>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Configure workspace appearance, verify Spring Boot connectivity, and review
              authentication roadmap status.
            </p>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 self-start rounded-lg border border-hairline surface-subtle px-3.5 py-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-zinc-200/70 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none dark:text-zinc-200 dark:hover:bg-white/[0.08]"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                <span>Switch to Light Theme</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                <span>Switch to Dark Theme</span>
              </>
            )}
          </button>
        </div>
      </section>

      <section className="surface-card card-elevation rounded-xl border border-hairline p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <Palette className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">
              Appearance &amp; Theme
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Saved locally in your browser and applied across all routes immediately.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {THEME_OPTIONS.map((option) => {
            const Icon = option.icon
            const isSelected = theme === option.id
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setTheme(option.id)}
                aria-pressed={isSelected}
                className={`flex flex-col rounded-xl border p-4 text-left transition-all focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none ${
                  isSelected
                    ? 'border-indigo-500 bg-indigo-500/[0.06] ring-1 ring-indigo-500/30 dark:border-indigo-400 dark:bg-indigo-500/10'
                    : 'border-hairline surface-subtle hover:border-zinc-300 dark:hover:border-white/[0.15]'
                }`}
              >
                <div
                  className={`mb-3.5 h-24 w-full rounded-lg border p-3 ${option.previewClass}`}
                  aria-hidden="true"
                >
                  <div className="flex h-full gap-2">
                    <div className={`w-10 rounded border ${option.cardClass}`} />
                    <div className="flex flex-1 flex-col gap-2">
                      <div className={`h-3 w-20 rounded ${option.barClass}`} />
                      <div className={`flex-1 rounded border ${option.cardClass}`} />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-zinc-700 dark:text-zinc-300" aria-hidden="true" />
                    <span className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">
                      {option.title}
                    </span>
                  </div>

                  {isSelected && (
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white">
                      <Check className="h-3 w-3" aria-hidden="true" />
                    </span>
                  )}
                </div>

                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  {option.description}
                </p>
              </button>
            )
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="surface-card card-elevation rounded-xl border border-hairline p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Activity className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">
                Backend API Health
              </h3>
            </div>
            <StatusBadge
              status={status === 'UP' ? 'live' : 'disconnected'}
              label={loading ? 'Checking...' : status}
            />
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
            Live check against <code className="rounded surface-subtle px-1.5 py-0.5">/actuator/health</code>.
            {error
              ? ' Start the Spring Boot backend on port 8080 to confirm live service health.'
              : ' Backend service responded normally.'}
          </p>
        </section>

        <section className="surface-card card-elevation rounded-xl border border-hairline p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Lock className="h-4 w-4 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">
                Authentication &amp; Access
              </h3>
            </div>
            <StatusBadge status="disconnected" label="Placeholder" />
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
            Authentication, role-based permissions, and workspace invitations are deferred
            to a future milestone.
          </p>
          <Link
            to="/auth"
            className="mt-3 inline-flex text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
          >
            View Account Placeholder →
          </Link>
        </section>
      </div>
    </div>
  )
}
