import apiClient from './apiClient'

export async function fetchDashboardOverview() {
  const response = await apiClient.get('/api/dashboard/overview')
  return response.data
}
