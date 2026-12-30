export const PROJECT_STATUS_OPTIONS = [
  {
    value: 'IDEA',
    label: 'Idea',
    shortLabel: 'Idea',
    summary: 'Topic validation & angle selection',
  },
  {
    value: 'RESEARCH',
    label: 'Research',
    shortLabel: 'Research',
    summary: 'Source gathering & audience insights',
  },
  {
    value: 'SCRIPTING',
    label: 'Scripting',
    shortLabel: 'Script',
    summary: 'Hook, retention beats & narration',
  },
  {
    value: 'STORYBOARD',
    label: 'Storyboard',
    shortLabel: 'Storyboard',
    summary: 'Scene sequencing & B-roll plan',
  },
  {
    value: 'VISUAL_PRODUCTION',
    label: 'Visual Production',
    shortLabel: 'Visuals',
    summary: 'Graphics, thumbnails & visual assets',
  },
  {
    value: 'VOICEOVER',
    label: 'Voiceover',
    shortLabel: 'Voice',
    summary: 'Audio recording & pacing passes',
  },
  {
    value: 'EDITING',
    label: 'Editing',
    shortLabel: 'Editing',
    summary: 'Timeline assembly & sound design',
  },
  {
    value: 'PACKAGING',
    label: 'Packaging',
    shortLabel: 'SEO',
    summary: 'Title clarity, tags & thumbnail packaging',
  },
  {
    value: 'READY_TO_PUBLISH',
    label: 'Ready to Publish',
    shortLabel: 'Ready',
    summary: 'Final QA checklist & release prep',
  },
  {
    value: 'PUBLISHED',
    label: 'Published',
    shortLabel: 'Publish',
    summary: 'Released on channel',
  },
]

export const PROJECT_STATUS_LABELS = Object.fromEntries(
  PROJECT_STATUS_OPTIONS.map((option) => [option.value, option.label]),
)

export function formatProjectStatus(status) {
  return PROJECT_STATUS_LABELS[status] ?? status ?? 'Unknown'
}

export function getProjectStageIndex(status) {
  const index = PROJECT_STATUS_OPTIONS.findIndex((option) => option.value === status)
  return index >= 0 ? index : 0
}

export function formatServerTimestamp(isoTimestamp) {
  if (!isoTimestamp) return '—'
  const date = new Date(isoTimestamp)
  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}
