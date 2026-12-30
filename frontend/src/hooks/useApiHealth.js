import { useEffect, useState } from 'react'
import apiClient from '../lib/apiClient'

export function useApiHealth() {
  const [state, setState] = useState({
    status: 'checking',
    loading: true,
    error: null,
  })

  useEffect(() => {
    let active = true

    apiClient
      .get('/actuator/health')
      .then((response) => {
        if (!active) return
        setState({
          status: response.data?.status ?? 'UNKNOWN',
          loading: false,
          error: null,
        })
      })
      .catch((err) => {
        if (!active) return
        setState({
          status: 'OFFLINE',
          loading: false,
          error: err.message || 'Unable to reach backend',
        })
      })

    return () => {
      active = false
    }
  }, [])

  return state
}
