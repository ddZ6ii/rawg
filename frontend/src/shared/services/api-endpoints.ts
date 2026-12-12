// Dependency-free on purpose: the MSW handlers import this module relatively,
// so it must not pull in axios, React or the `@/` alias.

// Base URL of the backend API (proxied to the backend, never RAWG directly).
const API_BASE_URL = '/api'

// API endpoints called by the frontend, relative to `API_BASE_URL`.
const API_ENDPOINTS = {
  games: '/games',
  genres: '/genres',
  platforms: '/platforms',
} as const

export { API_BASE_URL, API_ENDPOINTS }
