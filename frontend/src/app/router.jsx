import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import Layout from '../components/Layout'
import PlaceholderPage from '../components/PlaceholderPage'
import AgentsPage from '../features/agents/AgentsPage'
import AnalyticsPage from '../features/analytics/AnalyticsPage'
import AuthPage from '../features/auth/AuthPage'
import ChannelsPage from '../features/channels/ChannelsPage'
import DashboardPage from '../features/dashboard/DashboardPage'
import ProjectsPage from '../features/projects/ProjectsPage'
import SettingsPage from '../features/settings/SettingsPage'
import StudioPage from '../features/studio/pages/StudioPage'

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: '/studio', element: <StudioPage /> },
      { path: '/studio/:projectId', element: <StudioPage /> },
      { path: '/agents', element: <AgentsPage /> },
      { path: '/projects', element: <ProjectsPage /> },
      { path: '/channels', element: <ChannelsPage /> },
      { path: '/analytics', element: <AnalyticsPage /> },
      { path: '/settings', element: <SettingsPage /> },
      { path: '/auth', element: <AuthPage /> },
      {
        path: '*',
        element: (
          <PlaceholderPage
            title="Page Not Found"
            description="The requested route does not exist in the CreatorOS workspace."
            badgeLabel="404"
            badgeStatus="disconnected"
            action={{ label: 'Return to Overview', to: '/' }}
          />
        ),
      },
    ],
  },
])

export default function AppRouter() {
  return <RouterProvider router={router} />
}
