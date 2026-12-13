export const normalizeTheme = (theme) => theme === 'dark' ? 'dark' : 'light'

export function applyDocumentTheme(theme) {
  const normalized = normalizeTheme(theme)
  document.documentElement.classList.toggle('dark', normalized === 'dark')
  document.documentElement.dataset.theme = normalized
}

export function readInitialTheme(user) {
  try {
    if (user?.id) {
      const cached = localStorage.getItem(`querycraft_theme_${user.id}`)
      if (cached === 'light' || cached === 'dark') return cached
      if (user.theme === 'light' || user.theme === 'dark') return user.theme
    }
    const guestTheme = localStorage.getItem('querycraft_theme')
    return normalizeTheme(guestTheme)
  } catch {
    return 'light'
  }
}

export function cacheAuthenticatedTheme(user) {
  if (!user?.id || !['light', 'dark'].includes(user.theme)) return
  try {
    localStorage.setItem(`querycraft_theme_${user.id}`, user.theme)
    localStorage.setItem('querycraft_user', JSON.stringify(user))
  } catch {
    // The PostgreSQL preference remains authoritative if browser storage is unavailable.
  }
  applyDocumentTheme(user.theme)
}

export function cacheSelectedTheme(theme, user) {
  const normalized = normalizeTheme(theme)
  try {
    if (user?.id) {
      localStorage.setItem(`querycraft_theme_${user.id}`, normalized)
      const storedUser = JSON.parse(localStorage.getItem('querycraft_user') || '{}')
      if (String(storedUser.id) === String(user.id)) {
        localStorage.setItem('querycraft_user', JSON.stringify({ ...storedUser, theme: normalized }))
      }
    } else {
      localStorage.setItem('querycraft_theme', normalized)
    }
  } catch {
    // The preference API is the durable source of truth for signed-in users.
  }
  applyDocumentTheme(normalized)
}
