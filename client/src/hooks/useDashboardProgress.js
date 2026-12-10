import { useEffect, useState } from 'react'

function useDashboardProgress() {
  const [progress, setProgress] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    const loadProgress = async () => {
      try {
        const token = localStorage.getItem('querycraft_token')
        const response = await fetch(
          `${import.meta.env.VITE_API_URL}/dashboard/progress`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
          }
        )
        const data = await response.json()

        if (!response.ok || !data.success || !data.progress) {
          throw new Error(data.message || 'Unable to load learning progress.')
        }

        setProgress(data.progress)
      } catch (loadError) {
        if (loadError.name !== 'AbortError') {
          console.error('Learning progress error:', loadError.message)
          setError(loadError.message || 'Unable to load learning progress.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadProgress()

    return () => controller.abort()
  }, [])

  return { progress, loading, error }
}

export default useDashboardProgress
