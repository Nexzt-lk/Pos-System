import axios, { AxiosRequestConfig, AxiosResponse } from 'axios'

let apiStatus: 'online' | 'offline' | 'unknown' = 'unknown'
let nextCheckTime = 0

// Same-origin by default: the POS service serves the screens (packaged app) or the dev server proxies /api to it.
const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'

export const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  },
  timeout: 10000
})

// Request interceptor to attach auth token if available and handle fail-fast
axiosInstance.interceptors.request.use(
  (config) => {
    // If the API is known to be offline, reduce timeout significantly to fail fast
    if (apiStatus === 'offline') {
      if (Date.now() < nextCheckTime) {
        // Instantly reject to prevent ANY network delay (drops load time to 0s)
        return Promise.reject(new Error('The API is unavailable. Please retry shortly.'))
      } else {
        // Try once every 10 seconds with a very short timeout to see if it's back
        config.timeout = 500
      }
    }

    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor to handle errors cleanly
axiosInstance.interceptors.response.use(
  (response: AxiosResponse) => {
    apiStatus = 'online' // API is working
    return response
  },
  (error) => {
    if (error.response) { apiStatus = 'online'; error.message = error.response.data?.title || error.response.data?.message || error.message; return Promise.reject(error) }
    if (apiStatus !== 'offline') {
      console.warn('[API Client] Backend server unreachable, switching to offline mode.')
    }
    apiStatus = 'offline' // Mark as offline so subsequent requests fail instantly
    nextCheckTime = Date.now() + 10000 // Wait 10 seconds before checking again

    const errorData = error.response?.data
    let message = ''
    if (typeof errorData === 'string') {
      message = errorData
    } else if (errorData && typeof errorData === 'object') {
      message = errorData.error || errorData.message || errorData.title || JSON.stringify(errorData)
    }
    if (!message) {
      message = error.message || 'API request failed'
    }
    return Promise.reject(new Error(message))
  }
)

// Typed API client wrapper extracting response.data
export const apiClient = {
  get: async <T>(url: string, config?: AxiosRequestConfig): Promise<T> => {
    const response = await axiosInstance.get<T>(url, config)
    return response.data
  },
  post: async <T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> => {
    const response = await axiosInstance.post<T>(url, data, config)
    return response.data
  },
  put: async <T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> => {
    const response = await axiosInstance.put<T>(url, data, config)
    return response.data
  },
  delete: async <T>(url: string, config?: AxiosRequestConfig): Promise<T> => {
    const response = await axiosInstance.delete<T>(url, config)
    return response.data
  },
  patch: async <T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> => {
    const response = await axiosInstance.patch<T>(url, data, config)
    return response.data
  },
  instance: axiosInstance
}

export default apiClient
