import apiClient from '../../../lib/apiClient'

export async function fetchProjectScripts(projectId) {
  const response = await apiClient.get(`/api/projects/${projectId}/scripts`)
  return response.data
}

export async function createProjectScript(projectId, payload) {
  const response = await apiClient.post(`/api/projects/${projectId}/scripts`, payload)
  return response.data
}

export async function updateProjectScript(projectId, scriptId, payload) {
  const response = await apiClient.patch(
    `/api/projects/${projectId}/scripts/${scriptId}`,
    payload,
  )
  return response.data
}

export async function deleteProjectScript(projectId, scriptId) {
  await apiClient.delete(`/api/projects/${projectId}/scripts/${scriptId}`)
}
