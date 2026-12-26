import axios from 'axios'

const TOKEN_KEY = 'oralia_staff_token'

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'https://oralia-dpms-backend.vercel.app/api/v1',
  headers: {
    'Content-Type': 'application/json'
  }
})

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const hadToken = Boolean(localStorage.getItem(TOKEN_KEY))
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem('oralia_staff_user')
      const targetHash = hadToken ? '#/session-expired' : '#/login'
      if (
        !window.location.hash.includes('#/login') &&
        !window.location.hash.includes('#/session-expired')
      ) {
        window.location.hash = targetHash
      }
    }
    return Promise.reject(error)
  }
)

export { TOKEN_KEY }
