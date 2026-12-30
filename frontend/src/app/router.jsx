import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Layout from '../components/Layout'
import PlaceholderPage from '../components/PlaceholderPage'
import AgentsPage from '../features/agents/AgentsPage'
import AnalyticsPage from '../features/analytics/AnalyticsPage'
import AuthPage from '../features/auth/AuthPage'
import ChannelsPage from '../features/channels/ChannelsPage'
import DashboardPage from '../features/dashboard/DashboardPage'
import ProjectsPage from '../features/projects/ProjectsPage'
import SettingsPage from '../features/settings/SettingsPage'
import StudioPage from '../features/studio/StudioPage'

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DashboardPage />} />
          <Route path="/studio" element={<StudioPage />} />
          <Route path="/agents" element={<AgentsPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/channels" element={<ChannelsPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route
            path="*"
            element={
              <PlaceholderPage
                title="Page Not Found"
                description="The requested route does not exist in the Milestone 1 workspace shell."
                badgeLabel="404"
                badgeStatus="disconnected"
                action={{ label: 'Return to Overview', to: '/' }}
              />
            }
          />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
