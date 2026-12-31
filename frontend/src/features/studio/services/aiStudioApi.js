import apiClient from '../../../lib/apiClient'

export async function fetchAiStatus() {
  const response = await apiClient.get('/api/ai/status')
  return response.data
}

export async function requestSectionAiAssist(projectId, payload) {
  const response = await apiClient.post(
    `/api/projects/${projectId}/scripts/ai-assist`,
    payload,
    { timeout: 45000 },
  )
  return response.data
}
