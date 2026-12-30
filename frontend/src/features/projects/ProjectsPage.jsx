import { useMemo, useState } from 'react'
import { FolderKanban } from 'lucide-react'
import PlaceholderPage from '../../components/PlaceholderPage'
import ProjectsTable from '../../components/ProjectsTable'
import { DEMO_NOTICE, DEMO_RECENT_PROJECTS } from '../../data/demoDashboardData'

const STATUS_FILTERS = ['All', 'Idea', 'Scripting', 'Editing', 'Packaging', 'Published']

export default function ProjectsPage() {
  const [selectedStatus, setSelectedStatus] = useState('All')

  const filteredProjects = useMemo(() => {
    if (selectedStatus === 'All') return DEMO_RECENT_PROJECTS
    return DEMO_RECENT_PROJECTS.filter((project) => project.status === selectedStatus)
  }, [selectedStatus])

  return (
    <PlaceholderPage
      title="Projects"
      description="Central queue for active video concepts, scripts in progress, packaging reviews, and published releases."
      badgeLabel="Demo Preview Data"
      badgeStatus="demo"
      icon={FolderKanban}
      noticeTitle="Database persistence is not connected yet"
      noticeDescription={DEMO_NOTICE.summary}
      action={{ label: 'Open Video Studio', to: '/studio' }}
    >
      <ProjectsTable
        projects={filteredProjects}
        title="Video Production Queue"
        subtitle="Filter demonstration projects by workflow status."
        headerAction={
          <div
            role="group"
            aria-label="Filter projects by status"
            className="flex flex-wrap gap-1 rounded-lg border border-hairline surface-subtle p-1"
          >
            {STATUS_FILTERS.map((status) => {
              const active = selectedStatus === status
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setSelectedStatus(status)}
                  aria-pressed={active}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                      : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                  }`}
                >
                  {status}
                </button>
              )
            })}
          </div>
        }
      />
    </PlaceholderPage>
  )
}
