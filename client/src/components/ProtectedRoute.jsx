
import { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'

function ProtectedRoute() {
  const [isLoading, setIsLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    const verifyToken = async () => {
      const token = localStorage.getItem('querycraft_token')

      if (!token) {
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

        if (!response.ok) {
          localStorage.removeItem('querycraft_token')
          localStorage.removeItem('querycraft_user')
          setIsAuthenticated(false)
          return
        }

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

    return <Navigate to="/login" replace />
  }

  return <Outlet />
}

export default ProtectedRoute
