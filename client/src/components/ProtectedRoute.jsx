
import { useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { applyDocumentTheme, cacheAuthenticatedTheme } from '../utils/themePreference'

function ProtectedRoute() {
  const [isLoading, setIsLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const location = useLocation()

  useEffect(() => {
    const verifyToken = async () => {
      const token = localStorage.getItem('querycraft_token')

      if (!token) {
        applyDocumentTheme(localStorage.getItem('querycraft_theme') || 'light')
        setIsAuthenticated(false)
        setIsLoading(false)
        return
      }

      try {
        const response = await fetch(
          `${import.meta.env.VITE_API_URL}/auth/me`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        )

        const data = await response.json()
        if (!response.ok || !data.success || !data.user) {
          localStorage.removeItem('querycraft_token')
          localStorage.removeItem('querycraft_user')
          applyDocumentTheme(localStorage.getItem('querycraft_theme') || 'light')
          setIsAuthenticated(false)
          return
        }

        cacheAuthenticatedTheme(data.user)
        setIsAuthenticated(true)
      } catch (error) {
        console.error('Token verification failed:', error)
        setIsAuthenticated(false)
      } finally {
        setIsLoading(false)
      }
    }

    verifyToken()
  }, [retryCount])

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Verifying authentication...</p>
      </div>
    )
  }

  if (!isAuthenticated) {
    if (localStorage.getItem('querycraft_token')) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-3">
          <p>Unable to verify your session.</p>
          <button
            onClick={() => {
              setIsLoading(true)
              setRetryCount((count) => count + 1)
            }}
            className="rounded-lg bg-blue-600 px-4 py-2 text-white"
          >
            Try Again
          </button>
        </div>
      )
    }

    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <Outlet />
}

export default ProtectedRoute
