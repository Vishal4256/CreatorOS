import { formatProjectStatus } from '../constants/pipelineStages'

const CUSTOM_LABELS = {
  READY: 'Ready',
  UNCONFIGURED: 'Unconfigured',
  PLANNED_PHASE_4B: 'Planned (Phase 4B)',
  REQUIRES_YOUTUBE_ANALYTICS: 'Requires YouTube Analytics',
  PENDING: 'Pending',
  RUNNING: 'Running',
  COMPLETED: 'Completed',
  FAILED: 'Failed',
  CANCELLED: 'Cancelled',
  SKIPPED: 'Skipped',
}

const STATUS_STYLES = {
  PUBLISHED: {
    pill: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    dot: 'bg-emerald-500',
  },
  live: {
    pill: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    dot: 'bg-emerald-500',
  },
  READY: {
    pill: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    dot: 'bg-emerald-500',
  },
  COMPLETED: {
    pill: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    dot: 'bg-emerald-500',
  },
  READY_TO_PUBLISH: {
    pill: 'border-teal-500/25 bg-teal-500/10 text-teal-700 dark:text-teal-300',
    dot: 'bg-teal-500',
  },
  PACKAGING: {
    pill: 'border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300',
    dot: 'bg-sky-500',
  },
  EDITING: {
    pill: 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300',
    dot: 'bg-amber-500',
  },
  VOICEOVER: {
    pill: 'border-orange-500/25 bg-orange-500/10 text-orange-700 dark:text-orange-300',
    dot: 'bg-orange-500',
  },
  VISUAL_PRODUCTION: {
    pill: 'border-fuchsia-500/25 bg-fuchsia-500/10 text-fuchsia-700 dark:text-fuchsia-300',
    dot: 'bg-fuchsia-500',
  },
  STORYBOARD: {
    pill: 'border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-300',
    dot: 'bg-violet-500',
  },
  SCRIPTING: {
    pill: 'border-indigo-500/25 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
    dot: 'bg-indigo-500',
  },
  RUNNING: {
    pill: 'border-indigo-500/25 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
    dot: 'bg-indigo-500 animate-pulse',
  },
  RESEARCH: {
    pill: 'border-cyan-500/25 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
    dot: 'bg-cyan-500',
  },
  PENDING: {
    pill: 'border-cyan-500/25 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
    dot: 'bg-cyan-500',
  },
  IDEA: {
    pill: 'border-zinc-300 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-300',
    dot: 'bg-zinc-400',
  },
  FAILED: {
    pill: 'border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300',
    dot: 'bg-rose-500',
  },
  CANCELLED: {
    pill: 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300',
    dot: 'bg-amber-500',
  },
  UNCONFIGURED: {
    pill: 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300',
    dot: 'bg-amber-500',
  },
  unavailable: {
    pill: 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300',
    dot: 'bg-amber-500',
  },
  REQUIRES_YOUTUBE_ANALYTICS: {
    pill: 'border-zinc-300 bg-zinc-100 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-400',
    dot: 'bg-zinc-400',
  },
  PLANNED_PHASE_4B: {
    pill: 'border-zinc-300 bg-zinc-100 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-400',
    dot: 'bg-zinc-400',
  },
  SKIPPED: {
    pill: 'border-zinc-300 bg-zinc-100 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-400',
    dot: 'bg-zinc-400',
  },
  disconnected: {
    pill: 'border-zinc-300 bg-zinc-100 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-400',
    dot: 'bg-zinc-400',
  },
}

const DEFAULT_STYLE = STATUS_STYLES.IDEA

export default function StatusBadge({ status, label, className = '' }) {
  const style = STATUS_STYLES[status] ?? DEFAULT_STYLE
  const text = label ?? CUSTOM_LABELS[status] ?? formatProjectStatus(status)

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${style.pill} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      <span>{text}</span>
    </span>
  )
}
