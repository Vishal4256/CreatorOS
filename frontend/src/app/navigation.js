import {
  BarChart3,
  Bot,
  Clapperboard,
  FolderKanban,
  LayoutDashboard,
  Settings,
  Tv,
} from 'lucide-react'

export const SIDEBAR_NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/studio', label: 'AI Video Studio', icon: Clapperboard },
  { to: '/agents', label: 'AI Agents', icon: Bot },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/channels', label: 'Channels', icon: Tv },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export const ROUTE_TITLES = {
  '/': { title: 'Overview', subtitle: 'Workspace summary' },
  '/studio': { title: 'AI Video Studio', subtitle: 'Production pipeline' },
  '/agents': { title: 'AI Agents', subtitle: 'Workflow orchestration' },
  '/projects': { title: 'Projects', subtitle: 'Video pipeline queue' },
  '/channels': { title: 'Channels', subtitle: 'YouTube profiles' },
  '/analytics': { title: 'Analytics', subtitle: 'Performance overview' },
  '/settings': { title: 'Settings', subtitle: 'Preferences & status' },
  '/auth': { title: 'Account', subtitle: 'Authentication placeholder' },
}
