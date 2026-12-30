import { BarChart3 } from 'lucide-react'
import PerformanceChart from '../../components/PerformanceChart'
import PlaceholderPage from '../../components/PlaceholderPage'
import StatCard from '../../components/StatCard'
import {
  DEMO_NOTICE,
  DEMO_STATS,
  DEMO_WEEKLY_PERFORMANCE,
} from '../../data/demoDashboardData'

export default function AnalyticsPage() {
  return (
    <PlaceholderPage
      title="Analytics"
      description="Channel performance overview, weekly trend inspection, and future retention telemetry."
      badgeLabel="Demo Preview Data"
      badgeStatus="demo"
      icon={BarChart3}
      noticeTitle="YouTube Analytics API is not connected"
      noticeDescription={DEMO_NOTICE.summary}
      action={{ label: 'Back to Overview', to: '/' }}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {DEMO_STATS.map((stat) => (
          <StatCard
            key={stat.id}
            label={stat.label}
            value={stat.value}
            caption={stat.caption}
            delta={stat.delta}
            accent={stat.accent}
            icon={stat.icon}
          />
        ))}
      </div>

      <PerformanceChart
        data={DEMO_WEEKLY_PERFORMANCE}
        title="Weekly Channel Performance (Demo)"
        subtitle="Interactive demonstration series — switch between sample Views and Engagement %."
      />
    </PlaceholderPage>
  )
}
