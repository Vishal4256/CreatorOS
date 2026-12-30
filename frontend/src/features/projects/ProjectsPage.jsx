import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AlertCircle, FolderKanban, Plus, X } from 'lucide-react'
import PlaceholderPage from '../../components/PlaceholderPage'
import ProjectsTable from '../../components/ProjectsTable'
import { PROJECT_STATUS_OPTIONS } from '../../constants/pipelineStages'
import { useProjects } from '../../hooks/useProjects'
import { extractApiError } from '../../lib/projectsApi'

const FILTER_OPTIONS = [
  { value: 'ALL', label: 'All' },
  ...PROJECT_STATUS_OPTIONS,
]

const INITIAL_FORM = {
  title: '',
  category: '',
  format: '',
  notes: '',
  status: 'IDEA',
}

export default function ProjectsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [selectedStatus, setSelectedStatus] = useState('ALL')
  const [manualFormOpen, setManualFormOpen] = useState(false)
  const [formValues, setFormValues] = useState(INITIAL_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [mutationError, setMutationError] = useState(null)
  const [busyProjectId, setBusyProjectId] = useState(null)

  const showCreateForm = searchParams.get('create') === 'true' || manualFormOpen

  const {
    projects,
    loading,
    error,
    reload,
    createProject,
    updateProject,
    deleteProject,
  } = useProjects(selectedStatus)

  function closeCreateForm() {
    setManualFormOpen(false)
    if (searchParams.get('create')) {
      const nextParams = new URLSearchParams(searchParams)
      nextParams.delete('create')
      setSearchParams(nextParams, { replace: true })
    }
  }

  function handleToggleForm() {
    setMutationError(null)
    if (showCreateForm) {
      closeCreateForm()
    } else {
      setManualFormOpen(true)
    }
  }

  async function handleCreateSubmit(event) {
    event.preventDefault()
    setMutationError(null)
    setSubmitting(true)

    try {
      await createProject({
        title: formValues.title,
        category: formValues.category,
        format: formValues.format || null,
        notes: formValues.notes || null,
        status: formValues.status,
      })
      setFormValues(INITIAL_FORM)
      closeCreateForm()
    } catch (err) {
      setMutationError(extractApiError(err, 'Failed to create project.'))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleStatusChange(projectId, nextStatus) {
    setMutationError(null)
    setBusyProjectId(projectId)
    try {
      await updateProject(projectId, { status: nextStatus })
    } catch (err) {
      setMutationError(extractApiError(err, 'Failed to update project status.'))
    } finally {
      setBusyProjectId(null)
    }
  }

  async function handleDelete(project) {
    setMutationError(null)
    setBusyProjectId(project.id)
    try {
      await deleteProject(project.id)
    } catch (err) {
      setMutationError(extractApiError(err, 'Failed to delete project.'))
    } finally {
      setBusyProjectId(null)
    }
  }

  return (
    <PlaceholderPage
      title="Projects"
      description="Create, organize, and advance video projects across production stages. Records are stored in the local Spring Boot workspace database."
      badgeLabel="Local Workspace DB"
      badgeStatus="IDEA"
      icon={FolderKanban}
      noticeTitle="Local workspace persistence (authentication deferred)"
      noticeDescription="Projects created or updated here are saved directly in the backend H2 database. User-scoped accounts will be added when authentication is implemented."
      action={{ label: 'Back to Overview', to: '/' }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {loading
            ? 'Loading saved projects...'
            : error
              ? 'Backend unavailable'
              : `${projects.length} ${projects.length === 1 ? 'project' : 'projects'} shown`}
        </p>

        <button
          type="button"
          onClick={handleToggleForm}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-500 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none"
        >
          {showCreateForm ? (
            <>
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Cancel</span>
            </>
          ) : (
            <>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New Project</span>
            </>
          )}
        </button>
      </div>

      {mutationError && (
        <div
          role="alert"
          className="surface-card flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/[0.06] px-4 py-3 text-xs text-red-700 dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{mutationError}</span>
        </div>
      )}

      {showCreateForm && (
        <section className="surface-card card-elevation rounded-xl border border-indigo-500/30 p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">
              Create New Project
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Saves directly to the Spring Boot database with server-generated timestamps.
            </p>
          </div>

          <form onSubmit={handleCreateSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label
                  htmlFor="project-title"
                  className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Project Title <span className="text-red-500">*</span>
                </label>
                <input
                  id="project-title"
                  type="text"
                  required
                  maxLength={160}
                  value={formValues.title}
                  onChange={(event) =>
                    setFormValues((prev) => ({ ...prev, title: event.target.value }))
                  }
                  placeholder="e.g. Building a YouTube Workflow Engine"
                  className="w-full rounded-lg border border-hairline surface-subtle px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
                />
              </div>

              <div>
                <label
                  htmlFor="project-category"
                  className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Category <span className="text-red-500">*</span>
                </label>
                <input
                  id="project-category"
                  type="text"
                  required
                  maxLength={80}
                  value={formValues.category}
                  onChange={(event) =>
                    setFormValues((prev) => ({ ...prev, category: event.target.value }))
                  }
                  placeholder="e.g. Engineering, Education, Gear"
                  className="w-full rounded-lg border border-hairline surface-subtle px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
                />
              </div>

              <div>
                <label
                  htmlFor="project-format"
                  className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Format (optional)
                </label>
                <input
                  id="project-format"
                  type="text"
                  maxLength={80}
                  value={formValues.format}
                  onChange={(event) =>
                    setFormValues((prev) => ({ ...prev, format: event.target.value }))
                  }
                  placeholder="e.g. Deep Dive, Tutorial, Short"
                  className="w-full rounded-lg border border-hairline surface-subtle px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
                />
              </div>

              <div>
                <label
                  htmlFor="project-status"
                  className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Initial Stage
                </label>
                <select
                  id="project-status"
                  value={formValues.status}
                  onChange={(event) =>
                    setFormValues((prev) => ({ ...prev, status: event.target.value }))
                  }
                  className="w-full rounded-lg border border-hairline surface-subtle px-3 py-2 text-sm text-zinc-900 focus:border-indigo-500 focus:outline-none dark:bg-zinc-900 dark:text-zinc-100"
                >
                  {PROJECT_STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="project-notes"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Brief / Notes (optional)
              </label>
              <textarea
                id="project-notes"
                rows={3}
                maxLength={2000}
                value={formValues.notes}
                onChange={(event) =>
                  setFormValues((prev) => ({ ...prev, notes: event.target.value }))
                }
                placeholder="Core angle, target audience takeaway, or outline notes..."
                className="w-full rounded-lg border border-hairline surface-subtle px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={handleToggleForm}
                className="rounded-lg border border-hairline surface-subtle px-3.5 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-200/70 dark:text-zinc-300 dark:hover:bg-white/[0.08]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-500 disabled:opacity-60"
              >
                <span>{submitting ? 'Saving...' : 'Save Project'}</span>
              </button>
            </div>
          </form>
        </section>
      )}

      <ProjectsTable
        projects={projects}
        loading={loading}
        error={error}
        onRetry={reload}
        onStatusChange={handleStatusChange}
        onDelete={handleDelete}
        busyProjectId={busyProjectId}
        title="Workspace Projects"
        subtitle="Update production status inline or open a project inside Studio."
        emptyTitle={
          selectedStatus === 'ALL'
            ? 'No projects created yet'
            : `No projects in ${FILTER_OPTIONS.find((item) => item.value === selectedStatus)?.label ?? selectedStatus} stage`
        }
        emptyDescription="Use the New Project button above to persist your first video project."
        emptyAction={null}
        headerAction={
          <div
            role="group"
            aria-label="Filter projects by status"
            className="flex flex-wrap gap-1 rounded-lg border border-hairline surface-subtle p-1"
          >
            {FILTER_OPTIONS.map((option) => {
              const active = selectedStatus === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setSelectedStatus(option.value)}
                  aria-pressed={active}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                      : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                  }`}
                >
                  {option.label}
                </button>
              )
            })}
          </div>
        }
      />
    </PlaceholderPage>
  )
}
