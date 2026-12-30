import { useCallback, useEffect, useState } from 'react'
import {
  createProject as createProjectRequest,
  deleteProject as deleteProjectRequest,
  extractApiError,
  fetchProjects,
  updateProject as updateProjectRequest,
} from '../lib/projectsApi'

export function useProjects(statusFilter = 'ALL') {
  const [state, setState] = useState({
    loadedFilter: null,
    projects: [],
    error: null,
  })
  const [refreshing, setRefreshing] = useState(false)

  const reload = useCallback(async () => {
    setRefreshing(true)
    try {
      const items = await fetchProjects(statusFilter)
      setState({ loadedFilter: statusFilter, projects: items, error: null })
    } catch (err) {
      setState({
        loadedFilter: statusFilter,
        projects: [],
        error: extractApiError(err, 'Unable to load workspace projects.'),
      })
    } finally {
      setRefreshing(false)
    }
  }, [statusFilter])

  useEffect(() => {
    let active = true

    fetchProjects(statusFilter)
      .then((items) => {
        if (!active) return
        setState({ loadedFilter: statusFilter, projects: items, error: null })
      })
      .catch((err) => {
        if (!active) return
        setState({
          loadedFilter: statusFilter,
          projects: [],
          error: extractApiError(err, 'Unable to load workspace projects.'),
        })
      })

    return () => {
      active = false
    }
  }, [statusFilter])

  const createProject = useCallback(
    async (payload) => {
      const created = await createProjectRequest(payload)
      await reload()
      return created
    },
    [reload],
  )

  const updateProject = useCallback(
    async (id, payload) => {
      const updated = await updateProjectRequest(id, payload)
      await reload()
      return updated
    },
    [reload],
  )

  const deleteProject = useCallback(
    async (id) => {
      await deleteProjectRequest(id)
      await reload()
    },
    [reload],
  )

  const loading = refreshing || state.loadedFilter !== statusFilter

  return {
    projects: state.projects,
    loading,
    error: state.error,
    reload,
    createProject,
    updateProject,
    deleteProject,
  }
}
