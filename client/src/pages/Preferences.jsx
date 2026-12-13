import { useEffect, useState } from 'react'
import { Bell, Clock3, Save } from 'lucide-react'

const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '')

function Preferences({ theme, isDark = false, onSaved }) {
  const [settings, setSettings] = useState({ enabled: false, time: '18:00', timeZone: '' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const loadSettings = async () => {
      setLoading(true)
      setError('')
      try {
        const token = localStorage.getItem('querycraft_token')
        const response = await fetch(`${apiUrl}/preferences`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        })
        const data = await response.json()
        if (!response.ok || !data.success) throw new Error(data.message || 'Unable to load preferences.')
        const reminders = data.preferences?.reminders || {}
        setSettings({
          enabled: reminders.enabled === true,
          time: reminders.time || '18:00',
          timeZone: reminders.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        })
      } catch (loadError) {
        if (loadError.name !== 'AbortError') setError(loadError.message || 'Unable to load preferences.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    loadSettings()
    return () => controller.abort()
  }, [])

  const saveSettings = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const token = localStorage.getItem('querycraft_token')
      const response = await fetch(`${apiUrl}/preferences/reminders`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(settings),
      })
      const data = await response.json()
      if (!response.ok || !data.success) throw new Error(data.message || 'Unable to save reminder preferences.')
      setSettings(data.preferences)
      setSuccess('Reminder preferences saved.')
      onSaved?.()
    } catch (saveError) {
      setError(saveError.message || 'Unable to save reminder preferences.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className={`text-2xl font-bold ${theme.text}`}>Preferences</h1>
        <p className={`mt-1 text-sm ${theme.muted}`}>Choose how QueryCraft reminds you to keep practising.</p>
      </header>

      {error ? <p role="alert" className={`rounded-lg border px-4 py-3 text-sm ${isDark ? 'border-rose-900 bg-rose-950/40 text-rose-200' : 'border-red-300 bg-red-50 text-red-800'}`}>{error}</p> : null}
      {success ? <p role="status" className={`rounded-lg border px-4 py-3 text-sm ${isDark ? 'border-emerald-900 bg-emerald-950/40 text-emerald-200' : 'border-emerald-300 bg-emerald-50 text-emerald-800'}`}>{success}</p> : null}

      <form onSubmit={saveSettings} className={`rounded-2xl border ${theme.surface} p-5 sm:p-7`}>
        {loading ? (
          <p className={`text-sm ${theme.muted}`}>Loading your preferences…</p>
        ) : (
          <>
            <div className="flex items-start gap-3">
              <span className="rounded-xl bg-[#2F7D78]/10 p-3 text-[#2F7D78]"><Bell size={20} /></span>
              <div className="min-w-0 flex-1">
                <label htmlFor="learning-reminders" className={`font-semibold ${theme.text}`}>Learning reminders</label>
                <p className={`mt-1 text-sm leading-6 ${theme.muted}`}>
                  Show an in-app reminder when you have not practised by your chosen time. Reminders appear while QueryCraft is open; no push or email notifications are sent.
                </p>
              </div>
              <input
                id="learning-reminders"
                type="checkbox"
                checked={settings.enabled}
                onChange={(event) => setSettings((previous) => ({ ...previous, enabled: event.target.checked }))}
                className="mt-1 h-5 w-5 accent-[#2F7D78]"
              />
            </div>

            <div className={`mt-6 grid gap-4 border-t ${theme.border} pt-5 sm:grid-cols-2`}>
              <label className={`text-sm font-medium ${theme.text}`} htmlFor="reminder-time">
                <span className="mb-2 flex items-center gap-2"><Clock3 size={16} /> Preferred reminder time</span>
                <input
                  id="reminder-time"
                  type="time"
                  value={settings.time}
                  onChange={(event) => setSettings((previous) => ({ ...previous, time: event.target.value }))}
                  disabled={!settings.enabled}
                  className={`w-full rounded-lg border px-3 py-2.5 ${theme.input} disabled:cursor-not-allowed disabled:opacity-50`}
                />
                <span className={`mt-2 block text-xs font-normal ${theme.muted}`}>Time zone: {settings.timeZone || 'UTC'}</span>
              </label>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-[#245B73] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1B4A60] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Save size={16} /> {saving ? 'Saving…' : 'Save preferences'}
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  )
}

export default Preferences
