import { CheckCircle2, Eye, Film, Sparkles } from 'lucide-react'

export const DEMO_NOTICE = {
  badge: 'Demo Preview Data',
  summary:
    'Metrics, projects, and weekly charts below are static sample data for layout preview — not live YouTube Analytics.',
}

export const DEMO_STATS = [
  {
    id: 'total-videos',
    label: 'Total Videos',
    value: '24',
    caption: '3 active drafts in studio',
    delta: '+4 this month',
    accent: 'indigo',
    icon: Film,
  },
  {
    id: 'videos-published',
    label: 'Videos Published',
    value: '18',
    caption: '75% completion rate',
    delta: 'On schedule',
    accent: 'emerald',
    icon: CheckCircle2,
  },
  {
    id: 'total-views',
    label: 'Total Views',
    value: '482.4K',
    caption: 'Across sample 30d window',
    delta: '+12.4%',
    accent: 'indigo',
    icon: Eye,
  },
  {
    id: 'avg-engagement',
    label: 'Average Engagement',
    value: '6.8%',
    caption: 'Likes, comments & shares',
    delta: '+0.6 pts',
    accent: 'emerald',
    icon: Sparkles,
  },
]

export const DEMO_RECENT_PROJECTS = [
  {
    id: 'local-first-ai',
    title: 'Why Local-First AI Tools Are Winning Developers',
    format: '14 min deep dive',
    category: 'Developer Tools',
    lastUpdated: '2 hours ago',
    status: 'Scripting',
    actionLabel: 'Open Studio',
    to: '/studio?stage=script&project=local-first-ai',
  },
  {
    id: 'java-25-agents',
    title: 'Building a Multi-Agent Studio with Java 25',
    format: '18 min architecture',
    category: 'Backend Engineering',
    lastUpdated: 'Yesterday',
    status: 'Packaging',
    actionLabel: 'Open Studio',
    to: '/studio?stage=seo&project=java-25-agents',
  },
  {
    id: 'creator-audio-setup',
    title: '2027 Desk & Audio Chain Breakdown (Zero Fluff)',
    format: '11 min gear guide',
    category: 'Creator Setup',
    lastUpdated: '3 days ago',
    status: 'Published',
    actionLabel: 'View Project',
    to: '/projects',
  },
  {
    id: 'hook-teardown',
    title: 'How Top Tech Channels Hook Viewers in 15 Seconds',
    format: '9 min teardown',
    category: 'Creator Strategy',
    lastUpdated: '5 days ago',
    status: 'Idea',
    actionLabel: 'Open Studio',
    to: '/studio?stage=idea&project=hook-teardown',
  },
  {
    id: 'tailwind-v4-guide',
    title: 'Tailwind CSS v4 Design Systems in Production',
    format: '15 min walkthrough',
    category: 'Frontend Craft',
    lastUpdated: '1 week ago',
    status: 'Editing',
    actionLabel: 'Open Studio',
    to: '/studio?stage=editing&project=tailwind-v4-guide',
  },
]

export const DEMO_WEEKLY_PERFORMANCE = [
  { day: 'Mon', fullDay: 'Monday', views: 9400, engagement: 5.9 },
  { day: 'Tue', fullDay: 'Tuesday', views: 12100, engagement: 6.3 },
  { day: 'Wed', fullDay: 'Wednesday', views: 11300, engagement: 6.1 },
  { day: 'Thu', fullDay: 'Thursday', views: 15800, engagement: 6.8 },
  { day: 'Fri', fullDay: 'Friday', views: 19200, engagement: 7.2 },
  { day: 'Sat', fullDay: 'Saturday', views: 16400, engagement: 6.7 },
  { day: 'Sun', fullDay: 'Sunday', views: 21600, engagement: 7.5 },
]

export const PRODUCTION_PIPELINE_STAGES = [
  { key: 'idea', label: 'Idea', summary: 'Topic validation & angle selection' },
  { key: 'research', label: 'Research', summary: 'Source gathering & audience insights' },
  { key: 'script', label: 'Script', summary: 'Hook, retention beats & narration' },
  { key: 'storyboard', label: 'Storyboard', summary: 'Scene sequencing & B-roll plan' },
  { key: 'visuals', label: 'Visuals', summary: 'Graphics, thumbnails & motion assets' },
  { key: 'voiceover', label: 'Voiceover', summary: 'Audio recording & pacing passes' },
  { key: 'editing', label: 'Editing', summary: 'Timeline assembly & sound design' },
  { key: 'seo', label: 'SEO', summary: 'Title testing, tags & description' },
  { key: 'publishing', label: 'Publishing', summary: 'Scheduled release & chapters' },
  { key: 'analytics', label: 'Analytics', summary: 'Retention & CTR feedback loop' },
]
