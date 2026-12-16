import axios from 'axios'

import { API_BASE_URL } from './api-endpoints'

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  // A hung request fails as a network error instead of loading forever
  timeout: 15_000,
})
