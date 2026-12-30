import { Lock } from 'lucide-react'
import PlaceholderPage from '../../components/PlaceholderPage'

const AUTH_ROADMAP = [
  {
    eyebrow: 'Security Layer',
    title: 'Spring Security + JWT',
    description:
      'User sign-in, session refresh, and CSRF/CORS protection will live on the Spring Boot backend.',
  },
  {
    eyebrow: 'Workspaces',
    title: 'Multi-Tenant Roles',
    description:
      'Owner, Editor, and Reviewer roles for production teams collaborating on channel pipelines.',
  },
  {
    eyebrow: 'Integrations',
    title: 'OAuth Channel Linking',
    description:
      'Scoped Google/YouTube OAuth permissions stored encrypted server-side — never in frontend env files.',
  },
]

export default function AuthPage() {
  return (
    <PlaceholderPage
      title="Account & Authentication"
      description="Placeholder view for workspace sign-in, session security, and team access control."
      badgeLabel="Auth Deferred"
      badgeStatus="disconnected"
      icon={Lock}
      noticeTitle="Authentication is intentionally not implemented in Milestone 1"
      noticeDescription="No credentials are collected or validated here. Spring Security and workspace identity will be implemented in a later milestone."
      plannedItems={AUTH_ROADMAP}
      action={{ label: 'Go to Settings', to: '/settings' }}
    />
  )
}
