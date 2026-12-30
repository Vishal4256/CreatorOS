import { useCallback, useEffect, useState } from 'react'
import { fetchDashboardOverview } from '../lib/dashboardApi'
import { extractApiError } from '../lib/projectsApi'

export function useDashboardOverview() {
  const [state, setState] = useState({
    data: null,
    loading: true,
    error: null,
  })

  const reload = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }))
    try {
      const data = await fetchDashboardOverview()
      setState({ data, loading: false, error: null })
    } catch (error) {
      setState({
        data: null,
        loading: false,
        error: extractApiError(error, 'Unable to load dashboard overview.'),
      })
    }
  }, [])

  useEffect(() => {
    let active = true

    fetchDashboardOverview()
      .then((data) => {
        if (!active) return
        setState({ data, loading: false, error: null })
      })
      .catch((error) => {
        if (!active) return
        setState({
          data: null,
          loading: false,
          error: extractApiError(error, 'Unable to load dashboard overview.'),
        })
      })

    return () => {
      active = false
    }
  }, [])

  return {
    data: state.data,
    loading: state.loading,
    error: state.error,
    reload,
  }
}
