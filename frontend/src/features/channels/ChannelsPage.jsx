import { Tv } from 'lucide-react'
import PlaceholderPage from '../../components/PlaceholderPage'

const PLANNED_CHANNEL_MODULES = [
  {
    eyebrow: 'Channel Identity',
    title: 'Brand Voice & Tone Rules',
    description:
      'Store channel-specific vocabulary, pacing preferences, and editorial guardrails for future scripting workflows.',
  },
  {
    eyebrow: 'Audience Profiles',
    title: 'Viewer Personas & Topics',
    description:
      'Define core audience segments, skill levels, and content pillars to guide future topic research.',
  },
  {
    eyebrow: 'YouTube Sync',
    title: 'OAuth Channel Connection',
    description:
      'Secure server-side YouTube OAuth integration will be implemented alongside backend authentication.',
  },
]

export default function ChannelsPage() {
  return (
    <PlaceholderPage
      title="Channels"
      description="Manage YouTube channel profiles, audience personas, and editorial voice settings across your workspace."
      badgeLabel="Channel Sync Deferred"
      badgeStatus="disconnected"
      icon={Tv}
      noticeTitle="YouTube channel integration is not connected yet"
      noticeDescription="Connecting live YouTube channels and brand profiles will be added once authentication and backend persistence are implemented."
      plannedItems={PLANNED_CHANNEL_MODULES}
      action={{ label: 'Back to Overview', to: '/' }}
    />
  )
}
