import axios from 'axios'

const RAWG_API_BASE_URL = 'https://api.rawg.io/api'

const RAWG_API_ENDPOINTS = {
  games: '/games',
  genres: '/genres',
  platforms: '/platforms/lists/parents',
} as const

const RAWG_API_URLS = {
  games: `${RAWG_API_BASE_URL}${RAWG_API_ENDPOINTS.games}`,
  genres: `${RAWG_API_BASE_URL}${RAWG_API_ENDPOINTS.genres}`,
  platforms: `${RAWG_API_BASE_URL}${RAWG_API_ENDPOINTS.platforms}`,
} as const

const rawgClient = axios.create({
  baseURL: RAWG_API_BASE_URL,
  params: { key: process.env.RAWG_API_KEY },
})

export { RAWG_API_BASE_URL, RAWG_API_ENDPOINTS, RAWG_API_URLS, rawgClient }
