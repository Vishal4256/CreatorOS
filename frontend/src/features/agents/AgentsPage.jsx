import { Bot } from 'lucide-react'
import PlaceholderPage from '../../components/PlaceholderPage'

const PLANNED_AGENTS = [
  {
    eyebrow: 'Research Agent',
    title: 'Topic & Audience Analyst',
    description:
      'Planned to synthesize competitor formats, search demand, and audience pain points server-side.',
  },
  {
    eyebrow: 'Scripting Agent',
    title: 'Hook & Retention Architect',
    description:
      'Planned to structure cold opens, narrative beats, and voice-matched YouTube scripts with human approval.',
  },
  {
    eyebrow: 'Packaging Agent',
    title: 'Title, Thumbnail & SEO Reviewer',
    description:
      'Planned to evaluate title clarity, metadata, and chapter structure prior to publishing.',
  },
]

export default function AgentsPage() {
  return (
    <PlaceholderPage
      title="AI Agents"
      description="Multi-agent orchestration surface for coordinating specialized research, scripting, and packaging workflows."
      badgeLabel="Not Connected"
      badgeStatus="disconnected"
      icon={Bot}
      noticeTitle="No AI models or autonomous agents are running"
      noticeDescription="In Milestone 1, no Gemini or Claude API keys are configured and no agent runs are simulated. Server-side AI orchestration will be integrated via the Spring Boot backend in a future milestone."
      plannedItems={PLANNED_AGENTS}
      action={{ label: 'Back to Overview', to: '/' }}
    />
  )
}
