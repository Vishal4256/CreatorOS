import apiClient from './apiClient'

export function extractApiError(error, fallbackMessage = 'Request failed.') {
  const data = error?.response?.data
  if (data && typeof data === 'object') {
    const { detail, errors, title } = data
    if (errors && typeof errors === 'object') {
      const firstError = Object.values(errors)[0]
      if (firstError) return firstError
    }
    if (detail) return detail
    if (title) return title
  }

  const status = error?.response?.status
  const isProxyOrNetworkOffline =
    !error?.response ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    (status === 500 && typeof data !== 'object')

  if (isProxyOrNetworkOffline) {
    return 'Backend API is unavailable. Start the Spring Boot server on port 8080.'
  }

  return error?.message || fallbackMessage
}

export async function fetchProjects(status) {
  const params = status && status !== 'ALL' ? { status } : undefined
  const response = await apiClient.get('/api/projects', { params })
  return response.data
}

export async function fetchProjectById(id) {
  const response = await apiClient.get(`/api/projects/${id}`)
  return response.data
}

export async function createProject(payload) {
  const response = await apiClient.post('/api/projects', payload)
  return response.data
}

export async function updateProject(id, payload) {
  const response = await apiClient.patch(`/api/projects/${id}`, payload)
  return response.data
}

export async function deleteProject(id) {
  await apiClient.delete(`/api/projects/${id}`)
}
