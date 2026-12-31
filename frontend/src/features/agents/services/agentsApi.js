import apiClient from '../../../lib/apiClient'

export async function fetchAgentCatalog() {
  const response = await apiClient.get('/api/agents')
  return response.data
}

export async function fetchProjectAgentRuns(projectId) {
  const response = await apiClient.get(`/api/projects/${projectId}/agent-runs`)
  return response.data
}

export async function startProjectAgentRun(projectId, payload) {
  const response = await apiClient.post(
    `/api/projects/${projectId}/agent-runs`,
    payload,
  )
  return response.data
}

export async function fetchAgentRunDetail(projectId, runId) {
  const response = await apiClient.get(
    `/api/projects/${projectId}/agent-runs/${runId}`,
  )
  return response.data
}

export async function cancelAgentRun(projectId, runId) {
  const response = await apiClient.post(
    `/api/projects/${projectId}/agent-runs/${runId}/cancel`,
  )
  return response.data
}

export async function applyAgentScriptToStudio(projectId, runId, payload = {}) {
  const response = await apiClient.post(
    `/api/projects/${projectId}/agent-runs/${runId}/apply-script`,
    payload,
  )
  return response.data
}

export async function fetchProjectVideoPackage(projectId) {
  const response = await apiClient.get(`/api/projects/${projectId}/package`)
  return response.data
}

export async function saveRunDeliverablesToPackage(projectId, runId, payload) {
  const response = await apiClient.post(
    `/api/projects/${projectId}/agent-runs/${runId}/save-to-package`,
    payload,
  )
  return response.data
}

export function subscribeAgentRunEvents(
  projectId,
  runId,
  { onSnapshot, onError },
) {
  const base = apiClient.defaults.baseURL || ''
  const url = `${base}/api/projects/${projectId}/agent-runs/${runId}/events`
  const source = new EventSource(url)

  const eventNames = [
    'snapshot',
    'run_started',
    'step_started',
    'step_completed',
    'step_failed',
    'run_cancelling',
    'run_finished',
  ]

  function handleEvent(event) {
    try {
      const payload = JSON.parse(event.data)
      onSnapshot?.(payload)
    } catch {
      // Malformed stream frame falls back to DB polling cleanly
    }
  }

  for (const name of eventNames) {
    source.addEventListener(name, handleEvent)
  }

  source.onerror = () => {
    onError?.()
  }

  return () => {
    for (const name of eventNames) {
      source.removeEventListener(name, handleEvent)
    }
    source.close()
  }
}
