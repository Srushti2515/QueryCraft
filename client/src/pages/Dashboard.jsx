
import { useEffect, useMemo, useState } from 'react'
import SQLCourses from './course'
import SQLTutorials from './SQLTutorials'
import Profile from './Profile'
import MyProgress from './MyProgress'
import Achievements from './Achievements'
import PracticeQuestions from './PracticeQuestions'
import SQLPlayground from './SQLPlayground'
import SQLAssistant from './SQLAssistant'
import CourseDetails from './CourseDetails'
import Preferences from './Preferences'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { applyDocumentTheme, cacheSelectedTheme, readInitialTheme } from '../utils/themePreference'
import {
  LayoutDashboard,
  BookOpen,
  Code2,
  Trophy,
  Settings,
  Search,
  Bell,
  Clock3,
  Target,
  ArrowUpRight,
  Play,
  ChevronRight,
  Database,
  Sparkles,
  UserRound,
  Sun,
  Moon,
  Menu,
  X,
  TrendingUp,
  ListChecks,
  Bot,
  GraduationCap,
  SlidersHorizontal,
  LogOut,
} from 'lucide-react'

const navigation = [
  {
    section: 'OVERVIEW',
    items: [
      { name: 'Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    section: 'LEARN',
    items: [
      { name: 'SQL Courses', icon: GraduationCap },
      { name: 'SQL Tutorials', icon: BookOpen },
    ],
  },
  {
    section: 'PRACTICE',
    items: [
      { name: 'SQL Playground', icon: Code2 },
      { name: 'Practice Questions', icon: ListChecks },
    ],
  },
  {
    section: 'PERFORMANCE',
    items: [
      { name: 'My Progress', icon: TrendingUp },
      { name: 'Achievements', icon: Trophy },
    ],
  },
  {
    section: 'AI TOOLS',
    items: [
      { name: 'AI SQL Assistant', icon: Bot },
    ],
  },
  {
    section: 'SETTINGS',
    items: [
      { name: 'Profile', icon: UserRound },
      { name: 'Preferences', icon: SlidersHorizontal },
    ],
  },
]

const activities = []

const dashboardPageRoutes = {
  Dashboard: '/dashboard',
  'SQL Courses': '/dashboard/courses',
  'SQL Tutorials': '/dashboard/tutorials',
  'SQL Playground': '/dashboard/sql-playground',
  'Practice Questions': '/dashboard/practice-questions',
  'My Progress': '/dashboard/progress',
  Achievements: '/dashboard/achievements',
  'AI SQL Assistant': '/dashboard/assistant',
  Profile: '/dashboard/profile',
  Preferences: '/dashboard/preferences',
}

const getDashboardPage = (pathname) => Object.entries(dashboardPageRoutes)
  .find(([, path]) => path === pathname)?.[0] || 'Dashboard'

function Dashboard() {
  const [dashboardStats, setDashboardStats] = useState({
    totalQuestionsAttempted: 0,
    totalQuestionsSolved: 0,
    totalPoints: 0,
    currentStreak: 0,
    coursesEnrolled: 0,
    coursesCompleted: 0,
    overallLearningProgress: 0,
  })
  const [statsLoading, setStatsLoading] = useState(true)
  const [statsError, setStatsError] = useState('')
  const [statsReloadKey, setStatsReloadKey] = useState(0)
  const refreshDashboardStats = () => setStatsReloadKey((key) => key + 1)

  useEffect(() => {
    const controller = new AbortController()
    const fetchDashboardStats = async () => {
      setStatsLoading(true)
      setStatsError('')
      try {
        const token = localStorage.getItem('querycraft_token')
        if (!token) throw new Error('Please log in again to view your learning statistics.')
        const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '')

        const response = await fetch(
          `${apiUrl}/dashboard/progress`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
          }
        )

        const data = await response.json()

        if (!response.ok || !data.success || !data.progress?.summary) {
          throw new Error(data.message || 'Unable to load your learning statistics.')
        }

        const summary = data.progress.summary
        setDashboardStats({
          totalQuestionsAttempted: Number(summary.totalQuestionsAttempted) || 0,
          totalQuestionsSolved: Number(summary.totalQuestionsSolved) || 0,
          totalPoints: Number(summary.totalPoints) || 0,
          currentStreak: Number(summary.currentStreak) || 0,
          coursesEnrolled: Number(summary.coursesEnrolled) || 0,
          coursesCompleted: Number(summary.coursesCompleted) || 0,
          overallLearningProgress: Number(summary.overallLearningProgress) || 0,
        })
      } catch (error) {
        if (error.name !== 'AbortError' && !controller.signal.aborted) {
          setStatsError(error.message || 'Unable to load your learning statistics.')
        }
      } finally {
        if (!controller.signal.aborted) setStatsLoading(false)
      }
    }

    fetchDashboardStats()
    return () => controller.abort()
  }, [statsReloadKey])

  const navigate = useNavigate()
  const location = useLocation()
  const { courseId } = useParams()
  const selectedQuestionId = new URLSearchParams(location.search).get('questionId')
  const activePage = courseId ? 'SQL Courses' : getDashboardPage(location.pathname)

  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('querycraft_user')) || {}
    } catch {
      return {}
    }
  })
  // Keep all your remaining Dashboard code here.

  // Your existing return (...) should remain inside Dashboard().

  const [selectedQuestion, setSelectedQuestion] = useState(null)
  const [practiceQuestions, setPracticeQuestions] = useState([])
  const [questionDetailStatus, setQuestionDetailStatus] = useState('idle')
  const [questionDetailError, setQuestionDetailError] = useState('')
  const [enrolledCourses, setEnrolledCourses] = useState([])
  const [enrolledCoursesLoading, setEnrolledCoursesLoading] = useState(true)
  const [enrolledCoursesError, setEnrolledCoursesError] = useState('')
  const [enrollmentReloadKey, setEnrollmentReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    const loadEnrolledCourses = async () => {
      setEnrolledCoursesLoading(true)
      setEnrolledCoursesError('')
      try {
        const token = localStorage.getItem('querycraft_token')
        if (!token) throw new Error('Please log in again to view joined courses.')
        const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '')
        const response = await fetch(`${apiUrl}/courses/enrolled`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        const data = await response.json()
        if (!response.ok || !data.success || !Array.isArray(data.courses)) {
          throw new Error(data.message || 'Unable to load joined courses.')
        }
        if (active) setEnrolledCourses(data.courses)
      } catch (requestError) {
        if (active) setEnrolledCoursesError(requestError.message || 'Unable to load joined courses.')
      } finally {
        if (active) setEnrolledCoursesLoading(false)
      }
    }
    loadEnrolledCourses()
    return () => { active = false }
  }, [enrollmentReloadKey])

  useEffect(() => {
    if (activePage !== 'SQL Playground' || !selectedQuestionId) {
      setSelectedQuestion(null)
      setQuestionDetailStatus('idle')
      setQuestionDetailError('')
      return undefined
    }

    const controller = new AbortController()
    setQuestionDetailStatus('loading')
    setQuestionDetailError('')

    const loadQuestion = async () => {
      try {
        const token = localStorage.getItem('querycraft_token')
        if (!token) throw new Error('Please log in again to open this question.')

        const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '')
        const headers = { Authorization: `Bearer ${token}` }
        const [questionResponse, questionsResponse] = await Promise.all([
          fetch(`${apiUrl}/questions/${encodeURIComponent(selectedQuestionId)}`, {
            headers,
            signal: controller.signal,
          }),
          fetch(`${apiUrl}/questions`, { headers, signal: controller.signal }),
        ])
        const [questionData, questionsData] = await Promise.all([
          questionResponse.json(),
          questionsResponse.json(),
        ])
        if (!questionResponse.ok || !questionData.success || !questionData.question) {
          throw new Error(questionData.message || 'Unable to load this practice question.')
        }
        if (!questionsResponse.ok || !questionsData.success || !Array.isArray(questionsData.questions)) {
          throw new Error(questionsData.message || 'Unable to load the practice question list.')
        }

        if (!controller.signal.aborted) {
          setSelectedQuestion(questionData.question)
          setPracticeQuestions(questionsData.questions)
          setQuestionDetailStatus('loaded')
        }
      } catch (error) {
        if (error.name !== 'AbortError' && !controller.signal.aborted) {
          setQuestionDetailStatus('error')
          setQuestionDetailError(error.message || 'Unable to load this practice question.')
        }
      }
    }

    loadQuestion()
    return () => controller.abort()
  }, [activePage, selectedQuestionId])

  const openQuestion = (question) => {
    navigate(`/dashboard/sql-playground?questionId=${encodeURIComponent(question.id)}`)
  }

  const updateQuestionStatus = ({ questionId, attempted, solved }) => {
    const matchesQuestion = (item) => String(item.id) === String(questionId)
    setPracticeQuestions((items) => items.map((item) => (
      matchesQuestion(item)
        ? { ...item, attempted, solved }
        : item
    )))
    setSelectedQuestion((item) => item && matchesQuestion(item)
      ? { ...item, attempted, solved }
      : item)
    refreshDashboardStats()
  }
  const activeNavigationPage = courseId ? 'SQL Courses' : activePage

  const refreshEnrolledCourses = () => {
    setEnrollmentReloadKey((key) => key + 1)
    refreshDashboardStats()
  }
  const exploreCourse = (id) => navigate(`/dashboard/courses/${id}`)
  const backToCourses = () => {
    navigate(dashboardPageRoutes['SQL Courses'])
  }
  const [isDark, setIsDark] = useState(() => readInitialTheme(user) === 'dark')
  const [themeSaveError, setThemeSaveError] = useState('')
  const [mobileMenu, setMobileMenu] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [showNotifications, setShowNotifications] = useState(false)
  const [learningReminder, setLearningReminder] = useState({ due: false, loading: true, error: '' })
  const [reminderReloadKey, setReminderReloadKey] = useState(0)

  const handleLogout = () => {
    localStorage.removeItem('querycraft_token')
    localStorage.removeItem('querycraft_user')
    navigate('/login', { replace: true })
  }

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    const checkReminder = async () => {
      try {
        const token = localStorage.getItem('querycraft_token')
        if (!token) throw new Error('Please log in again to check your reminders.')
        const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '')
        const response = await fetch(`${apiUrl}/preferences/reminders/check`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        })
        const data = await response.json()
        if (!response.ok || !data.success || !data.reminder) {
          throw new Error(data.message || 'Unable to check your learning reminder.')
        }
        if (active) setLearningReminder({ due: data.reminder.reminderDue === true, loading: false, error: '' })
      } catch (error) {
        if (active && error.name !== 'AbortError') {
          setLearningReminder({ due: false, loading: false, error: error.message || 'Unable to check your learning reminder.' })
        }
      }
    }
    checkReminder()
    const intervalId = window.setInterval(checkReminder, 5 * 60 * 1000)
    return () => {
      active = false
      controller.abort()
      window.clearInterval(intervalId)
    }
  }, [reminderReloadKey, statsReloadKey])

  const dismissLearningReminder = async () => {
    setLearningReminder((previous) => ({ ...previous, loading: true, error: '' }))
    try {
      const token = localStorage.getItem('querycraft_token')
      const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '')
      const response = await fetch(`${apiUrl}/preferences/reminders/dismiss`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await response.json()
      if (!response.ok || !data.success) throw new Error(data.message || 'Unable to dismiss your reminder.')
      setLearningReminder({ due: false, loading: false, error: '' })
    } catch (error) {
      setLearningReminder((previous) => ({ ...previous, loading: false, error: error.message || 'Unable to dismiss your reminder.' }))
    }
  }

  const theme = isDark
    ? {
        page: 'bg-[#101A24] text-[#E8EEF3]',
        sidebar: 'bg-[#142230] border-[#263746]',
        surface: 'bg-[#182936] border-[#2B3D4B]',
        surfaceAlt: 'bg-[#1E303E]',
        text: 'text-[#E8EEF3]',
        muted: 'text-[#A0B0BD]',
        subtle: 'text-[#758896]',
        border: 'border-[#2B3D4B]',
        input: 'bg-[#182936] border-[#344957] text-[#E8EEF3]',
        hover: 'hover:bg-[#263B49]',
        active: 'bg-[#244B50] text-[#8ED3C5]',
        progressBg: 'bg-[#30414E]',
      }
    : {
        page: 'bg-[#F4F7F8] text-[#19324D]',
        sidebar: 'bg-white border-[#E5EBEF]',
        surface: 'bg-white border-[#E5EBEF]',
        surfaceAlt: 'bg-[#F1F6F5]',
        text: 'text-[#19324D]',
        muted: 'text-[#657786]',
        subtle: 'text-[#91A0AB]',
        border: 'border-[#E5EBEF]',
        input: 'bg-white border-[#E1E8EC] text-[#19324D]',
        hover: 'hover:bg-[#F2F6F7]',
        active: 'bg-[#E6F2F0] text-[#286D68]',
        progressBg: 'bg-[#E9EFF1]',
      }

  const filteredActivities = useMemo(() => {
    const query = searchQuery.toLowerCase().trim()

    if (!query) return activities

    return activities.filter((activity) =>
      `${activity.title} ${activity.category} ${activity.status}`
        .toLowerCase()
        .includes(query)
    )
  }, [searchQuery])

  useEffect(() => {
    applyDocumentTheme(isDark ? 'dark' : 'light')
  }, [isDark])

  useEffect(() => {
    const knownPage = location.pathname === '/dashboard'
      || location.pathname === '/dashboard/'
      || location.pathname === '/dashboard/courses'
      || Boolean(courseId)
      || Object.values(dashboardPageRoutes).includes(location.pathname)
    if (!knownPage) navigate('/dashboard', { replace: true })
  }, [courseId, location.pathname, navigate])

  const navigateTo = (page) => {
    setMobileMenu(false)
    navigate(dashboardPageRoutes[page] || '/dashboard')
  }

  const toggleTheme = async () => {
    const nextTheme = isDark ? 'light' : 'dark'
    setThemeSaveError('')
    setIsDark(nextTheme === 'dark')
    cacheSelectedTheme(nextTheme, user)
    const token = localStorage.getItem('querycraft_token')
    if (!token) return

    try {
      const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '')
      const response = await fetch(`${apiUrl}/preferences/theme`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ theme: nextTheme }),
      })
      const data = await response.json()
      if (!response.ok || !data.success || !['light', 'dark'].includes(data.preferences?.theme)) {
        throw new Error(data.message || 'Unable to save your theme preference.')
      }
      cacheSelectedTheme(data.preferences.theme, user)
      setIsDark(data.preferences.theme === 'dark')
    } catch (error) {
      setIsDark(isDark)
      cacheSelectedTheme(isDark ? 'dark' : 'light', user)
      setThemeSaveError(error.message || 'Unable to save your theme preference.')
    }
  }

  return (
    <div className={`min-h-screen ${theme.page} transition-colors duration-300`}>
      <div className="flex min-h-screen">

        {/* Mobile sidebar backdrop */}
        {mobileMenu && (
          <button
            aria-label="Close navigation"
            onClick={() => setMobileMenu(false)}
            className="fixed inset-0 z-40 bg-black/40 md:hidden"
          />
        )}

        {/* Sidebar */}
        <aside
          className={`
            fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col
            border-r ${theme.sidebar} p-5
            transition-transform duration-300
            md:sticky md:top-0 md:h-screen md:translate-x-0
            ${mobileMenu ? 'translate-x-0' : '-translate-x-full'}
          `}
        >
          {/* Brand */}
          <div className="mb-9 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#245B73] text-white">
                <Database size={21} />
              </div>

              <div>
                <h1 className={`text-lg font-bold tracking-tight ${theme.text}`}>
                  QueryCraft 
                </h1>
                <p className={`text-[11px] ${theme.subtle}`}>
                  SQL Learning Platform
                </p>
              </div>
            </div>

            <button
              onClick={() => setMobileMenu(false)}
              className={`rounded-lg p-2 md:hidden ${theme.hover}`}
              aria-label="Close menu"
            >
              <X size={19} />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-6 overflow-y-auto">
            {navigation.map((group) => (
              <div key={group.section}>
                <p
                  className={`mb-2 px-3 text-[10px] font-bold tracking-[0.15em] ${theme.subtle}`}
                >
                  {group.section}
                </p>

                <div className="space-y-1">
                  {group.items.map(({ name, icon: Icon }) => (
                    <button
                      key={name}
                      onClick={() => navigateTo(name)}
                      className={`
                        flex w-full items-center gap-3 rounded-lg px-3 py-2.5
                        text-left text-[13px] font-medium transition-colors
                        ${
                          activeNavigationPage === name
                            ? theme.active
                            : `${theme.muted} ${theme.hover}`
                        }
                      `}
                    >
                      <Icon size={17} strokeWidth={1.8} />
                      <span>{name}</span>

                      {activeNavigationPage === name && (
                        <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#36A6A0]" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </nav>

          {/* Bottom AI card */}
          <div className={`mt-5 rounded-xl border ${theme.border} ${theme.surfaceAlt} p-4`}>
            <div className="mb-3 flex items-center gap-2">
              <Sparkles size={17} className="text-[#2F8D85]" />
              <span className={`text-sm font-semibold ${theme.text}`}>
                Need SQL help?
              </span>
            </div>

            <p className={`mb-3 text-xs leading-5 ${theme.muted}`}>
              Understand queries and get guided hints with AI assistance.
            </p>

            <button
              onClick={() => navigateTo('AI SQL Assistant')}
              className="flex items-center gap-2 text-xs font-semibold text-[#2F8D85] hover:text-[#36A6A0]"
            >
              Open AI Assistant
              <ArrowUpRight size={14} />
            </button>
          </div>

          {/* Sidebar footer */}
          <div className={`mt-4 border-t ${theme.border} pt-4`}>
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#DCEBEA] text-sm font-bold text-[#245B73]">
                S
              </div>

              <div className="min-w-0 flex-1">
                <p className={`truncate text-sm font-semibold ${theme.text}`}>
                  {user.fullName || 'Student Account'}
                </p>
                <p className={`text-[11px] ${theme.subtle}`}>
                  {user.email || 'Learning account'}
                </p>
              </div>

              <button
                onClick={() => navigateTo('Profile')}
                className={`rounded-lg p-2 ${theme.muted} ${theme.hover}`}
                aria-label="Open profile"
              >
                <Settings size={17} />
              </button>
            </div>

            <button
              onClick={handleLogout}
              className={`mt-3 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-500 transition-colors ${
                isDark ? 'hover:bg-red-900/20' : 'hover:bg-red-50'
              }`}
            >
              <LogOut size={17} />
              <span>Log out</span>
            </button>
          </div>
        </aside>

        {/* Main area */}
        <main className="min-w-0 flex-1">

          {/* Top navigation */}
          <header className={`sticky top-0 z-30 border-b ${theme.sidebar} px-4 py-3 sm:px-6 lg:px-9`}>
            <div className="flex items-center justify-between gap-3">

              <div className="flex min-w-0 items-center gap-3">
                <button
                  onClick={() => setMobileMenu(true)}
                  className={`rounded-lg p-2 md:hidden ${theme.hover}`}
                  aria-label="Open menu"
                >
                  <Menu size={21} />
                </button>

                <div className="min-w-0">
                  <p className={`hidden text-xs sm:block ${theme.subtle}`}>
                    Workspace / {activeNavigationPage}
                  </p>
                  <h2 className={`truncate text-lg font-semibold ${theme.text}`}>
                    {activeNavigationPage}
                  </h2>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:gap-3">

                {/* Search */}
                <div className={`hidden items-center gap-2 rounded-lg border px-3 py-2 sm:flex ${theme.input}`}>
                  <Search size={16} className={theme.subtle} />
                  <input
                    type="text"
                    placeholder="Search activity..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-32 bg-transparent text-xs outline-none placeholder:text-[#91A0AB] lg:w-44"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                {/* Notifications */}
                <div className="relative">
                  <button
                    onClick={() => setShowNotifications(!showNotifications)}
                    className={`relative rounded-lg border ${theme.border} p-2.5 ${theme.muted} ${theme.hover}`}
                    aria-label="Notifications"
                  >
                    <Bell size={18} />
                    {learningReminder.due ? <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#D6A65D]" /> : null}
                  </button>

                  {showNotifications && (
                    <div className={`absolute right-0 top-12 z-50 w-64 rounded-xl border ${theme.surface} p-4 shadow-xl`}>
                      <p className={`mb-2 text-sm font-semibold ${theme.text}`}>
                        Notifications
                      </p>
                      {learningReminder.due ? (
                        <>
                          <p className={`text-xs leading-5 ${theme.muted}`}>You have not practised SQL today yet. A short practice session can keep your learning streak going.</p>
                          <button
                            type="button"
                            onClick={dismissLearningReminder}
                            disabled={learningReminder.loading}
                            className="mt-3 rounded-md bg-[#245B73] px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
                          >
                            {learningReminder.loading ? 'Please wait…' : 'Dismiss reminder'}
                          </button>
                        </>
                      ) : learningReminder.error ? (
                        <p role="alert" className="text-xs leading-5 text-rose-500">{learningReminder.error}</p>
                      ) : learningReminder.loading ? (
                        <p className={`text-xs leading-5 ${theme.muted}`}>Checking your learning reminder…</p>
                      ) : (
                        <p className={`text-xs leading-5 ${theme.muted}`}>You're all caught up. New learning updates will appear here.</p>
                      )}
                    </div>
                  )}
                </div>

                {/* Theme switch */}
                <button
                  onClick={toggleTheme}
                  className={`rounded-lg border ${theme.border} p-2.5 ${theme.muted} ${theme.hover}`}
                  aria-label="Toggle light and dark mode"
                  aria-pressed={isDark}
                  title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                >
                  {isDark ? <Sun size={18} /> : <Moon size={18} />}
                </button>
                {themeSaveError && (
                  <span className="max-w-48 text-[10px] leading-4 text-rose-500" role="alert">
                    {themeSaveError}
                  </span>
                )}

                {/* Profile */}
                <button
                  onClick={() => navigateTo('Profile')}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#245B73] text-sm font-semibold text-white"
                  aria-label="Profile"
                >
                  {user.fullName?.charAt(0).toUpperCase() || 'S'}
                </button>
              </div>
            </div>

            {/* Mobile search */}
            <div className={`mt-3 flex items-center gap-2 rounded-lg border px-3 py-2 sm:hidden ${theme.input}`}>
              <Search size={16} className={theme.subtle} />
              <input
                type="text"
                placeholder="Search activities..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-transparent text-xs outline-none"
              />
            </div>
          </header>

          {/* Page content */}
          <div className="mx-auto max-w-[1500px] p-4 sm:p-6 lg:p-9">

{courseId ? (
  <CourseDetails
    courseId={courseId}
    theme={theme}
    onBack={backToCourses}
    onEnrollmentChanged={refreshEnrolledCourses}
  />
) : activePage === 'Dashboard' ? (
  <DashboardHome
    user={user}
    isDark={isDark}
    theme={theme}
    navigateTo={navigateTo}
    filteredActivities={filteredActivities}
    dashboardStats={dashboardStats}
    statsLoading={statsLoading}
    statsError={statsError}
    onRetryStats={refreshDashboardStats}
    enrolledCourses={enrolledCourses}
    enrolledCoursesLoading={enrolledCoursesLoading}
    enrolledCoursesError={enrolledCoursesError}
    onRetryEnrollments={refreshEnrolledCourses}
    onOpenCourse={exploreCourse}
  />
) : activePage === 'SQL Courses' ? (
  <SQLCourses theme={theme} onExploreCourse={exploreCourse} />
) : activePage === 'SQL Tutorials' ? (
  <SQLTutorials theme={theme} navigateTo={navigateTo} />
) : activePage === 'Profile' ? (
  <Profile isDark={isDark} />
) : activePage === 'My Progress' ? (
  <MyProgress isDark={isDark} />
  ) : activePage === 'Achievements' ? (
  <Achievements isDark={isDark} />
  ) : activePage === 'Practice Questions' ? (
  <PracticeQuestions
    isDark={isDark}
    onSelectQuestion={openQuestion}
    onQuestionsLoaded={setPracticeQuestions}
  />
  ) : activePage === 'SQL Playground' ? (
<SQLPlayground
  isDark={isDark}
  question={selectedQuestion}
  questions={practiceQuestions}
  onSelectQuestion={openQuestion}
  onQuestionStatusUpdate={updateQuestionStatus}
  questionDetailStatus={questionDetailStatus}
  questionDetailError={questionDetailError}
/>
) : activePage === 'AI SQL Assistant' ? (
  <SQLAssistant isDark={isDark} theme={theme} />
) : activePage === 'Preferences' ? (
  <Preferences theme={theme} isDark={isDark} onSaved={() => setReminderReloadKey((key) => key + 1)} />
) : (
  <SectionPlaceholder
    page={activePage}
    theme={theme}
    navigateTo={navigateTo}
  />
)}
            {/* Footer */}
            <footer className={`mt-10 border-t ${theme.border} py-5 text-center`}>
              <p className={`text-[11px] ${theme.subtle}`}>
                QueryCraft  · Learn SQL. Practice. Improve.
              </p>
            </footer>
          </div>
        </main>
      </div>
    </div>
  )


/* Dashboard home */

function DashboardHome({ user, isDark, theme, navigateTo, filteredActivities, dashboardStats, statsLoading, statsError, onRetryStats, enrolledCourses = [], enrolledCoursesLoading, enrolledCoursesError, onRetryEnrollments, onOpenCourse }) {
  return (
    <>
      {/* Welcome banner */}
      <section className="relative mb-7 overflow-hidden rounded-2xl bg-[#193A50] p-6 text-white sm:p-8">

        {/* Decorative background graphics */}
        <div className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-2 -top-12 h-48 w-48 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -bottom-28 right-36 h-56 w-56 rounded-full bg-[#36A6A0]/10 blur-2xl" />

        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-xl">
            <p className="mb-3 text-[11px] font-semibold tracking-[0.2em] text-[#A9D8D0]">
              YOUR SQL LEARNING WORKSPACE
            </p>

            <h1 className="text-2xl font-bold leading-tight sm:text-3xl">
               Welcome back, {user.fullName.split(' ')[0]}.
            </h1>

            <p className="mt-3 max-w-lg text-sm leading-6 text-[#D1DFE7]">
              Keep building your SQL knowledge. Explore lessons, practise queries
              and make consistent progress towards your goals.
            </p>

            <button
              onClick={() => navigateTo('SQL Playground')}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#E3B66C] px-5 py-3 text-xs font-bold text-[#19324D] transition hover:bg-[#F0C982]"
            >
              <Play size={15} fill="currentColor" />
              Continue Learning
              <ArrowUpRight size={15} />
            </button>
          </div>

          {/* Abstract database illustration */}
          <div className="hidden h-36 w-40 items-center justify-center md:flex">
            <div className="relative flex h-28 w-28 items-center justify-center rounded-full border border-white/15 bg-white/5">
              <Database size={54} strokeWidth={1.1} className="text-[#A9D8D0]" />
              <div className="absolute -right-1 top-3 h-3 w-3 rounded-full bg-[#E3B66C]" />
              <div className="absolute -bottom-1 left-4 h-2 w-2 rounded-full bg-[#A9D8D0]" />
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      {statsError && (
        <div className={`mb-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-300/60 px-4 py-3 text-xs ${isDark ? 'bg-rose-950/30 text-rose-200' : 'bg-rose-50 text-rose-700'}`} role="alert">
          <span>{statsError}</span>
          <button onClick={onRetryStats} className="font-semibold underline underline-offset-2">Try again</button>
        </div>
      )}
      <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Questions Attempted"
          value={statsLoading ? '…' : statsError ? '—' : dashboardStats.totalQuestionsAttempted}
          subtitle="Unique practice questions"
          icon={Code2}
          theme={theme}
          accent="#477BA3"
        />

        <StatCard
          title="Problems Solved"
          value={statsLoading ? '…' : statsError ? '—' : dashboardStats.totalQuestionsSolved}
          subtitle="Passed all required test cases"
          icon={Code2}
          theme={theme}
          accent="#2F8D85"
        />

        <StatCard
          title="Total Points"
          value={statsLoading ? '…' : statsError ? '—' : dashboardStats.totalPoints}
          subtitle="Earned from first-time solves"
          icon={Trophy}
          theme={theme}
          accent="#D6A65D"
        />

        <StatCard
          title="Current Streak"
          value={statsLoading ? '…' : statsError ? '—' : `${dashboardStats.currentStreak} days`}
          subtitle="Consecutive active days"
          icon={TrendingUp}
          theme={theme}
          accent="#648B72"
        />

        <StatCard
          title="Courses Joined"
          value={statsLoading ? '…' : statsError ? '—' : dashboardStats.coursesEnrolled}
          subtitle={statsLoading || statsError ? 'Saved to your account' : `${dashboardStats.coursesCompleted} completed`}
          icon={Target}
          theme={theme}
          accent="#477BA3"
        />

        <StatCard
          title="Overall Learning Progress"
          value={statsLoading ? '…' : statsError ? '—' : `${dashboardStats.overallLearningProgress}%`}
          subtitle={statsLoading || statsError ? 'Course completion' : `${dashboardStats.coursesCompleted} of ${dashboardStats.coursesEnrolled} courses completed`}
          icon={Clock3}
          theme={theme}
          accent="#648B72"
        />
      </section>

      {/* Weekly activity and courses */}
      <section className="mb-7 grid grid-cols-1 gap-5 xl:grid-cols-2">

        {/* Weekly activity chart */}
        <div className={`rounded-xl border ${theme.surface} p-5 sm:p-6`}>
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h3 className={`text-sm font-bold ${theme.text}`}>
                Learning Activity
              </h3>
              <p className={`mt-1 text-xs ${theme.muted}`}>
                Recent course and practice activity
              </p>
            </div>

            <button
              onClick={() => navigateTo('My Progress')}
              className={`rounded-lg border ${theme.border} px-3 py-2 text-[11px] ${theme.muted}`}
            >
              View progress
            </button>
          </div>

          <div className={`flex min-h-36 items-center justify-center rounded-lg ${theme.surfaceAlt} p-5 text-center`}>
            <p className={`max-w-sm text-xs leading-5 ${theme.muted}`}>
              Activity history will appear here when course and practice activity tracking is available.
            </p>
          </div>
        </div>

        {/* Continue learning */}
        <div className={`rounded-xl border ${theme.surface} p-5 sm:p-6`}>
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className={`text-sm font-bold ${theme.text}`}>
                Continue Learning
              </h3>
              <p className={`mt-1 text-xs ${theme.muted}`}>
                Pick up where you left off
              </p>
            </div>

            <button
              onClick={() => navigateTo('SQL Courses')}
              className="text-xs font-semibold text-[#2F8D85]"
            >
              All courses
            </button>
          </div>

          {enrolledCoursesLoading ? (
            <p className={`py-5 text-center text-xs ${theme.muted}`} role="status">Loading your joined courses…</p>
          ) : enrolledCoursesError ? (
            <div className="py-5 text-center">
              <p className="text-xs text-rose-500" role="alert">{enrolledCoursesError}</p>
              <button onClick={onRetryEnrollments} className="mt-2 text-xs font-semibold text-[#2F8D85]">Try again</button>
            </div>
          ) : enrolledCourses.length === 0 ? (
            <div className="py-5 text-center">
              <p className={`text-xs ${theme.muted}`}>You have not joined a course yet.</p>
              <button onClick={() => navigateTo('SQL Courses')} className="mt-2 text-xs font-semibold text-[#2F8D85]">Explore SQL courses</button>
            </div>
          ) : (
          <div className="space-y-4">
            {enrolledCourses.map((course) => (
              <div
                key={course.id}
                className={`rounded-lg border ${theme.border} p-4`}
              >
                <button onClick={() => onOpenCourse(course.id)} className="flex w-full items-start gap-3 text-left">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#E5F2EF] text-[#286D68]">
                    <Database size={19} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h4 className={`text-sm font-semibold ${theme.text}`}>
                      {course.title}
                    </h4>
                    <p className={`mt-1 text-[11px] ${theme.muted}`}>
                      {course.difficulty} · {course.lessonCount} lessons · {course.estimatedHours} hours
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1 text-[10px] font-semibold text-[#2F8D85]">Continue learning <ChevronRight size={12} /></span>
                  </div>
                </button>
              </div>
            ))}
          </div>
          )}
        </div>
      </section>

      {/* AI suggestions */}
      <section className={`mb-7 flex flex-col justify-between gap-4 rounded-xl border ${theme.border} ${theme.surfaceAlt} p-5 sm:flex-row sm:items-center sm:p-6`}>
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#DCEBEA] text-[#286D68]">
            <Sparkles size={20} />
          </div>

          <div>
            <h3 className={`text-sm font-bold ${theme.text}`}>
              Your AI Learning Assistant
            </h3>
            <p className={`mt-1 max-w-xl text-xs leading-5 ${theme.muted}`}>
              Get help understanding SQL errors, learn alternative queries
              and receive guided hints while practising.
            </p>
          </div>
        </div>

        <button
          onClick={() => navigateTo('AI SQL Assistant')}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#245B73] px-4 py-3 text-xs font-semibold text-white hover:bg-[#1B4A60]"
        >
          Explore AI Assistant
          <ArrowUpRight size={15} />
        </button>
      </section>

      {/* Recent activity */}
      <section className={`rounded-xl border ${theme.surface} p-5 sm:p-6`}>
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h3 className={`text-sm font-bold ${theme.text}`}>
              Recent Activity
            </h3>
            <p className={`mt-1 text-xs ${theme.muted}`}>
              Your latest learning activities
            </p>
          </div>

          <button
            onClick={() => navigateTo('My Progress')}
            className="flex shrink-0 items-center gap-1 text-xs font-semibold text-[#2F8D85]"
          >
            View all <ChevronRight size={15} />
          </button>
        </div>

        <div>
          {filteredActivities.length > 0 ? (
            filteredActivities.map((activity) => (
              <div
                key={activity.title}
                className={`flex flex-col justify-between gap-3 border-b ${theme.border} py-4 last:border-0 last:pb-0 sm:flex-row sm:items-center`}
              >
                <div className="flex items-center gap-3">
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${theme.surfaceAlt}`}>
                    <Code2 size={17} className="text-[#2F8D85]" />
                  </div>

                  <div>
                    <p className={`text-xs font-semibold ${theme.text}`}>
                      {activity.title}
                    </p>
                    <p className={`mt-1 text-[11px] ${theme.muted}`}>
                      {activity.category}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 pl-12 sm:pl-0">
                  <span className={`text-[11px] ${theme.muted}`}>
                    {activity.time}
                  </span>

                  <span
                    className={`rounded-md px-2.5 py-1 text-[10px] font-semibold ${
                      activity.status === 'Completed'
                        ? 'bg-[#E5F2EF] text-[#28776F]'
                        : 'bg-[#FFF3DE] text-[#A7772D]'
                    }`}
                  >
                    {activity.status}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <p className={`py-6 text-center text-xs ${theme.muted}`}>
              Recent activity is not available yet.
            </p>
          )}
        </div>
      </section>

    </>
  )
}

/* Statistic card */

function StatCard({ title, value, subtitle, icon: Icon, theme, accent }) {
  return (
    <div className={`rounded-xl border ${theme.surface} p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md`}>
      <div className="mb-5 flex items-center justify-between">
        <p className={`text-xs font-medium ${theme.muted}`}>
          {title}
        </p>

        <div
          className="flex h-9 w-9 items-center justify-center rounded-lg"
          style={{
            backgroundColor: `${accent}18`,
            color: accent,
          }}
        >
          <Icon size={19} />
        </div>
      </div>

      <h3 className={`text-2xl font-bold tracking-tight ${theme.text}`}>
        {value}
      </h3>

      <p className={`mt-2 text-[11px] ${theme.subtle}`}>
        {subtitle}
      </p>
    </div>
  )
}

/* Progress item */

/* Placeholder for future navigation pages */

function SectionPlaceholder({ page, theme, navigateTo }) {
  const descriptions = {
    'SQL Courses': 'Explore structured SQL courses and recommended learning paths.',
    'SQL Tutorials': 'Learn SQL concepts through easy, step-by-step tutorials.',
    'SQL Playground': 'Write, execute and improve your SQL queries in an interactive editor.',
    'Practice Questions': 'Explore SQL questions organised by topic and difficulty.',
    'My Progress': 'Track your learning journey, completed lessons and practice performance.',
    Achievements: 'View milestones and achievements earned during your learning journey.',
    'AI SQL Assistant': 'Get help with query explanations, SQL errors and learning hints.',
    Profile: 'Manage your student profile and account information.',
    Preferences: 'Customise your learning experience and dashboard preferences.',
  }

  return (
    <section className={`rounded-2xl border ${theme.surface} p-6 sm:p-10`}>
      <div className="mx-auto flex max-w-xl flex-col items-center text-center">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E5F2EF] text-[#286D68]">
          <Database size={30} />
        </div>

        <p className={`mb-2 text-[10px] font-bold tracking-[0.18em] ${theme.subtle}`}>
          QUERYCRAFT WORKSPACE
        </p>

        <h1 className={`text-2xl font-bold ${theme.text}`}>
          {page}
        </h1>

        <p className={`mt-3 text-sm leading-6 ${theme.muted}`}>
          {descriptions[page] || 'Explore this section of QueryCraft .'}
        </p>

        <div className={`mt-7 w-full rounded-xl border ${theme.border} ${theme.surfaceAlt} p-5`}>
          <div className="mb-3 flex items-center justify-center gap-2 text-[#2F8D85]">
            <Sparkles size={17} />
            <span className="text-xs font-semibold">Coming in the next development stage</span>
          </div>

          <p className={`text-xs leading-5 ${theme.muted}`}>
            This section is currently a navigation placeholder. We'll implement
            its real features and connect them to the backend in later stages.
          </p>
        </div>

        <button
          onClick={() => navigateTo('Dashboard')}
          className="mt-6 flex items-center gap-2 rounded-lg bg-[#245B73] px-5 py-3 text-xs font-semibold text-white transition hover:bg-[#1B4A60]"
        >
          <LayoutDashboard size={15} />
          Back to Dashboard
        </button>
      </div>
    </section>
  )
}
}

export default Dashboard 
