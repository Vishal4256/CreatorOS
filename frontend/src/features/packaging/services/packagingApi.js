import apiClient from '../../../lib/apiClient'

export async function fetchProjectPackage(projectId) {
  const response = await apiClient.get(`/api/projects/${projectId}/package`)
  return response.data
}

export async function createProjectPackage(projectId, payload = {}) {
  const response = await apiClient.post(
    `/api/projects/${projectId}/package`,
    payload,
  )
  return response.data
}

export async function updateProjectPackage(projectId, payload) {
  const response = await apiClient.patch(
    `/api/projects/${projectId}/package`,
    payload,
  )
  return response.data
}
