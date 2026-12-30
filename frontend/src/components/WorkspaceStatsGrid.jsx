import { CheckCircle2, Eye, FolderKanban, Sparkles } from 'lucide-react'
import StatCard from './StatCard'

export default function WorkspaceStatsGrid({ data, loading, error }) {
  const backendUnavailable = Boolean(error) || (!loading && !data)
  const hasCounts = !loading && !backendUnavailable && Boolean(data)

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Total Projects"
        value={hasCounts ? data.totalProjects : 0}
        loading={loading}
        unavailable={backendUnavailable}
        caption={
          loading
            ? 'Loading workspace record...'
            : backendUnavailable
              ? 'Backend API unavailable'
              : data.totalProjects === 0
                ? 'No projects created yet'
                : 'Persisted in workspace database'
        }
        statusLabel={backendUnavailable ? 'Unavailable' : 'Database'}
        statusVariant={backendUnavailable ? 'unavailable' : 'live'}
        accent="indigo"
        icon={FolderKanban}
      />

      <StatCard
        label="Videos Published"
        value={hasCounts ? data.videosPublished : 0}
        loading={loading}
        unavailable={backendUnavailable}
        caption={
          loading
            ? 'Loading workspace record...'
            : backendUnavailable
              ? 'Backend API unavailable'
              : data.videosPublished === 0
                ? 'No videos published yet'
                : 'Projects in Published stage'
        }
        statusLabel={backendUnavailable ? 'Unavailable' : 'Database'}
        statusVariant={backendUnavailable ? 'unavailable' : 'live'}
        accent="emerald"
        icon={CheckCircle2}
      />

      <StatCard
        label="Total Views"
        value={data?.totalViews}
        loading={loading}
        unavailable={
          backendUnavailable || !data?.analyticsAvailable || data?.totalViews === null
        }
        caption={
          loading
            ? 'Checking channel connection...'
            : backendUnavailable
              ? 'Backend API unavailable'
              : 'Connect your YouTube channel'
        }
        statusLabel={backendUnavailable ? 'Offline' : 'Not Connected'}
        statusVariant={backendUnavailable ? 'unavailable' : 'disconnected'}
        icon={Eye}
      />

      <StatCard
        label="Average Engagement"
        value={
          data?.averageEngagement !== null && data?.averageEngagement !== undefined
            ? `${data.averageEngagement}%`
            : null
        }
        loading={loading}
        unavailable={
          backendUnavailable ||
          !data?.analyticsAvailable ||
          data?.averageEngagement === null
        }
        caption={
          loading
            ? 'Checking channel connection...'
            : backendUnavailable
              ? 'Backend API unavailable'
              : 'Analytics not available yet'
        }
        statusLabel={backendUnavailable ? 'Offline' : 'Not Connected'}
        statusVariant={backendUnavailable ? 'unavailable' : 'disconnected'}
        icon={Sparkles}
      />
    </div>
  )
}
