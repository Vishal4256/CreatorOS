import { BarChart3 } from 'lucide-react'
import PerformanceChart from '../../components/PerformanceChart'
import PlaceholderPage from '../../components/PlaceholderPage'
import WorkspaceStatsGrid from '../../components/WorkspaceStatsGrid'
import { useDashboardOverview } from '../../hooks/useDashboardOverview'

export default function AnalyticsPage() {
  const { data, loading, error, reload } = useDashboardOverview()
  const backendUnavailable = Boolean(error) || (!loading && !data)

  return (
    <PlaceholderPage
      title="Analytics"
      description="Channel performance telemetry and workspace project counts."
      badgeLabel={
        loading
          ? 'Checking'
          : backendUnavailable
            ? 'Backend Unavailable'
            : data?.analyticsAvailable
              ? 'YouTube Connected'
              : 'YouTube Not Connected'
      }
      badgeStatus={
        backendUnavailable
          ? 'unavailable'
          : data?.analyticsAvailable
            ? 'live'
            : 'disconnected'
      }
      icon={BarChart3}
      noticeTitle="YouTube Analytics integration is not connected yet"
      noticeDescription="Total Views, Average Engagement, and time-series charts remain unavailable until genuine YouTube OAuth and analytics ingestion are implemented. Only saved database project counts are reported."
      action={{ label: 'Back to Overview', to: '/' }}
    >
      <WorkspaceStatsGrid data={data} loading={loading} error={error} />

      <PerformanceChart
        data={data?.weeklyAnalytics ?? []}
        available={Boolean(data?.analyticsAvailable)}
        loading={loading}
        error={error}
        onRetry={reload}
        title="YouTube Channel Analytics"
        subtitle="Time-series metrics will render here once YouTube Analytics is connected."
      />
    </PlaceholderPage>
  )
}
