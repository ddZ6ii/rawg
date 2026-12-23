import axios from 'axios'

import { API_BASE_URL } from './api-endpoints'

const API_TIMEOUT_MS = 15_000

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  // A hung request fails as a network error instead of loading forever
  timeout: API_TIMEOUT_MS,
})
