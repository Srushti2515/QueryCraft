
import { useEffect, useMemo, useState } from 'react'
import SQLCourses from './course'
import Profile from './Profile'
import MyProgress from './MyProgress'
import Achievements from './Achievements'
import WeeklyMonthlyProgress from './WeeklyMonthlyProgress';
import PracticeQuestions, { questions } from './PracticeQuestions'
import SQLPlayground from './SQLPlayground'
import { useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  BookOpen,
  Code2,
  Trophy,
  BarChart3,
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
  CheckCircle2,
  Flame,
  TrendingUp,
  CalendarDays,
  ListChecks,
  Bot,
  GraduationCap,
  SlidersHorizontal,
  CircleHelp ,
  LogOut,
  Plus,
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
      { name: 'Challenges', icon: Target },
      { name: 'Daily Challenge', icon: CalendarDays },
      { name: 'Practice Questions', icon: ListChecks },
    ],
  },
  {
    section: 'PERFORMANCE',
    items: [
      { name: 'My Progress', icon: TrendingUp },
      { name: 'Achievements', icon: Trophy },
      { name: 'Weekly / Monthly Progress', icon: BarChart3 },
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

const activities = [
  {
    title: 'SELECT Statement Basics',
    category: 'SQL Fundamentals',
    time: 'Today',
    status: 'Completed',
  },
  {
    title: 'Filtering with WHERE',
    category: 'SQL Practice',
    time: 'Yesterday',
    status: 'Completed',
  },
  {
    title: 'Understanding JOINs',
    category: 'SQL Fundamentals',
    time: 'Yesterday',
    status: 'In progress',
  },
  {
    title: 'Aggregate Functions',
    category: 'SQL Practice',
    time: '2 days ago',
    status: 'Completed',
  },
]

const weeklyActivity = [
  { day: 'Mon', value: 35 },
  { day: 'Tue', value: 58 },
  { day: 'Wed', value: 42 },
  { day: 'Thu', value: 78 },
  { day: 'Fri', value: 55 },
  { day: 'Sat', value: 10 },
  { day: 'Sun', value: 30 },
]

const courses = [
  {
    title: 'SQL Fundamentals',
    chapter: 'Chapter 4 · Joins and Relationships',
    progress: 68,
    label: 'In progress',
  },
  {
    title: 'Database Design',
    chapter: 'Chapter 2 · Relational Models',
    progress: 35,
    label: 'Continue course',
  },
]

function Dashboard() {
  const [totalQuestionsSolved, setTotalQuestionsSolved] = useState(0)
  const [statsLoading, setStatsLoading] = useState(true)

  useEffect(() => {
    const fetchDashboardStats = async () => {
      try {
        const token = localStorage.getItem('querycraft_token')

        const response = await fetch(
          `${import.meta.env.VITE_API_URL}/dashboard/stats`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Failed to fetch dashboard stats')
        }

        setTotalQuestionsSolved(data.stats.totalQuestionsSolved)
      } catch (error) {
        console.error('Dashboard stats error:', error.message)
      } finally {
        setStatsLoading(false)
      }
    }

    fetchDashboardStats()
  }, [])

  const navigate = useNavigate()

  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('querycraft_user')) || {}
    } catch {
      return {}
    }
  })
  // Keep all your remaining Dashboard code here.

  // Your existing return (...) should remain inside Dashboard().

  const [activePage, setActivePage] = useState('Dashboard')
  const [selectedQuestion, setSelectedQuestion] = useState(null)

  const openQuestion = (question) => {
  setSelectedQuestion(question)
  setActivePage('SQL Playground')
}
  const [isDark, setIsDark] = useState(false)
  const [mobileMenu, setMobileMenu] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [showNotifications, setShowNotifications] = useState(false)

  const handleLogout = () => {
    localStorage.removeItem('querycraft_token')
    localStorage.removeItem('querycraft_user')
    navigate('/login', { replace: true })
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

  const navigateTo = (page) => {
    setActivePage(page)
    setMobileMenu(false)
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
                          activePage === name
                            ? theme.active
                            : `${theme.muted} ${theme.hover}`
                        }
                      `}
                    >
                      <Icon size={17} strokeWidth={1.8} />
                      <span>{name}</span>

                      {activePage === name && (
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
                    Workspace / {activePage}
                  </p>
                  <h2 className={`truncate text-lg font-semibold ${theme.text}`}>
                    {activePage}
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
                    <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#D6A65D]" />
                  </button>

                  {showNotifications && (
                    <div className={`absolute right-0 top-12 z-50 w-64 rounded-xl border ${theme.surface} p-4 shadow-xl`}>
                      <p className={`mb-2 text-sm font-semibold ${theme.text}`}>
                        Notifications
                      </p>
                      <p className={`text-xs leading-5 ${theme.muted}`}>
                        You're all caught up. New learning updates will appear here.
                      </p>
                    </div>
                  )}
                </div>

                {/* Theme switch */}
                <button
                  onClick={() => setIsDark(!isDark)}
                  className={`rounded-lg border ${theme.border} p-2.5 ${theme.muted} ${theme.hover}`}
                  aria-label="Toggle light and dark mode"
                  title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                >
                  {isDark ? <Sun size={18} /> : <Moon size={18} />}
                </button>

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

{activePage === 'Dashboard' ? (
  <DashboardHome
    user={user}  
    theme={theme}
    isDark={isDark}
    navigateTo={navigateTo}
    filteredActivities={filteredActivities}
    totalQuestionsSolved={totalQuestionsSolved}
    statsLoading={statsLoading}
  />
) : activePage === 'SQL Courses' ? (
  <SQLCourses theme={theme} navigateTo={navigateTo} />
) : activePage === 'Profile' ? (
  <Profile isDark={isDark} />
) : activePage === 'My Progress' ? (
  <MyProgress isDark={isDark} />
  ) : activePage === 'Achievements' ? (
  <Achievements isDark={isDark} />
  ) : activePage === 'Weekly / Monthly Progress' ? (
  <WeeklyMonthlyProgress isDark={isDark} />
  ) : activePage === 'Practice Questions' ? (
  <PracticeQuestions isDark={isDark} navigateTo={navigateTo} onSelectQuestion={openQuestion} />
  ) : activePage === 'SQL Playground' ? (
<SQLPlayground isDark={isDark} question={selectedQuestion} questions={questions} onSelectQuestion={setSelectedQuestion} />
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

function DashboardHome({ user, theme, isDark, navigateTo, filteredActivities,totalQuestionsSolved,statsLoading}) {
  console.log('DashboardHome user:', user)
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
      <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Problems Solved"
          value={statsLoading ? '...' : totalQuestionsSolved}
          subtitle="Practice questions"
          icon={Code2}
          theme={theme}
          accent="#2F8D85"
        />

        <StatCard
          title="Learning Progress"
          value="68%"
          subtitle="Course completion"
          icon={Target}
          theme={theme}
          accent="#477BA3"
        />

        <StatCard
          title="Current Streak"
          value="5 Days"
          subtitle="Learning consistency"
          icon={Flame}
          theme={theme}
          accent="#D6A65D"
        />

        <StatCard
          title="Study Time"
          value="12.5 hrs"
          subtitle="Total learning time"
          icon={Clock3}
          theme={theme}
          accent="#648B72"
        />
      </section>

      {/* Main content grid */}
      <section className="mb-7 grid grid-cols-1 gap-5 xl:grid-cols-3">

        {/* Learning progress */}
        <div className={`rounded-xl border ${theme.surface} p-5 sm:p-6 xl:col-span-2`}>
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h3 className={`text-sm font-bold ${theme.text}`}>
                Learning Progress
              </h3>
              <p className={`mt-1 text-xs ${theme.muted}`}>
                Track your course completion
              </p>
            </div>

            <button
              onClick={() => navigateTo('My Progress')}
              className="flex items-center gap-1 text-xs font-semibold text-[#2F8D85]"
            >
              View details <ChevronRight size={15} />
            </button>
          </div>

          <div className="mb-6 flex items-end justify-between">
            <div>
              <p className={`text-3xl font-bold ${theme.text}`}>68%</p>
              <p className={`mt-1 text-xs ${theme.muted}`}>
                Overall course progress
              </p>
            </div>
            <span className="rounded-md bg-[#E5F2EF] px-2.5 py-1 text-[10px] font-semibold text-[#28776F]">
              Learning in progress
            </span>
          </div>

          <div className={`mb-7 h-2 overflow-hidden rounded-full ${theme.progressBg}`}>
            <div className="h-full w-[68%] rounded-full bg-[#36A6A0]" />
          </div>

          <div className="space-y-5">
            <ProgressItem title="SQL Fundamentals" progress={100} theme={theme} />
            <ProgressItem title="Filtering & Sorting" progress={80} theme={theme} />
            <ProgressItem title="Joins & Relationships" progress={45} theme={theme} />
            <ProgressItem title="Subqueries" progress={20} theme={theme} />
          </div>
        </div>

        {/* Daily challenge */}
        <div className={`rounded-xl border ${theme.surface} p-5 sm:p-6`}>
          <div className="mb-5 flex items-center justify-between">
            <h3 className={`text-sm font-bold ${theme.text}`}>
              Daily SQL Challenge
            </h3>
            <Target size={19} className="text-[#2F8D85]" />
          </div>

          <div className={`mb-4 rounded-lg ${theme.surfaceAlt} p-4`}>
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[10px] font-bold tracking-wider text-[#2F8D85]">
                BEGINNER
              </span>
              <span className={`text-[10px] ${theme.muted}`}>
                10 min
              </span>
            </div>

            <h4 className={`text-sm font-semibold leading-6 ${theme.text}`}>
              Retrieve all students who scored more than 80 marks.
            </h4>

            <p className={`mt-3 text-xs leading-5 ${theme.muted}`}>
              Use the SELECT statement and WHERE condition to solve this query.
            </p>
          </div>

          <button
            onClick={() => navigateTo('Daily Challenge')}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#286D68] py-3 text-xs font-semibold text-white transition hover:bg-[#205C57]"
          >
            Start Challenge
            <ArrowUpRight size={15} />
          </button>
        </div>
      </section>

      {/* Weekly activity and courses */}
      <section className="mb-7 grid grid-cols-1 gap-5 xl:grid-cols-2">

        {/* Weekly activity chart */}
        <div className={`rounded-xl border ${theme.surface} p-5 sm:p-6`}>
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h3 className={`text-sm font-bold ${theme.text}`}>
                Weekly Activity
              </h3>
              <p className={`mt-1 text-xs ${theme.muted}`}>
                Your learning activity this week
              </p>
            </div>

            <button
              onClick={() => navigateTo('Weekly / Monthly Progress')}
              className={`rounded-lg border ${theme.border} px-3 py-2 text-[11px] ${theme.muted}`}
            >
              This week
            </button>
          </div>

          <div className="mb-3 flex items-end justify-between">
            <div>
              <p className={`text-2xl font-bold ${theme.text}`}>8.5 hrs</p>
              <p className={`mt-1 text-[11px] ${theme.muted}`}>
                Total study time · Demo data
              </p>
            </div>

            <div className="flex items-center gap-1 text-xs font-semibold text-[#2F8D85]">
              <TrendingUp size={15} />
              Weekly overview
            </div>
          </div>

          <div className="mt-6 flex h-36 items-end justify-between gap-3">
            {weeklyActivity.map((item, index) => (
              <div
                key={`${item.day}-${index}`}
                className="flex h-full flex-1 flex-col items-center justify-end gap-2"
              >
                <div className="flex h-full w-full items-end">
                  <div
                    title={`${item.value}% activity`}
                    className={`w-full rounded-t-md transition-all duration-300 ${
                      index === 5 ? 'bg-[#2F8D85]' : 'bg-[#B9D9D2]'
                    }`}
                    style={{ height: `${item.value}%` }}
                  />
                </div>
                <span className={`text-[10px] ${theme.muted}`}>
                  {item.day}
                </span>
              </div>
            ))}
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

          <div className="space-y-4">
            {courses.map((course) => (
              <div
                key={course.title}
                className={`rounded-lg border ${theme.border} p-4`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#E5F2EF] text-[#286D68]">
                    <Database size={19} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h4 className={`text-sm font-semibold ${theme.text}`}>
                      {course.title}
                    </h4>
                    <p className={`mt-1 text-[11px] ${theme.muted}`}>
                      {course.chapter}
                    </p>

                    <div className="mt-3 flex items-center justify-between">
                      <div className={`h-1.5 flex-1 overflow-hidden rounded-full ${theme.progressBg}`}>
                        <div
                          className="h-full rounded-full bg-[#36A6A0]"
                          style={{ width: `${course.progress}%` }}
                        />
                      </div>
                      <span className={`ml-3 text-[10px] font-semibold ${theme.muted}`}>
                        {course.progress}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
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
              No activities match your search.
            </p>
          )}
        </div>
      </section>

      {/* Demo data note */}
      <p className={`mt-5 text-center text-[10px] ${theme.subtle}`}>
        Dashboard figures and activity are sample data for the UI prototype.
      </p>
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

function ProgressItem({ title, progress, theme }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className={`text-xs font-medium ${theme.text}`}>
          {title}
        </span>

        <span className={`text-[11px] ${theme.muted}`}>
          {progress}%
        </span>
      </div>

      <div className={`h-1.5 overflow-hidden rounded-full ${theme.progressBg}`}>
        <div
          className="h-full rounded-full bg-[#36A6A0] transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  )
}

/* Placeholder for future navigation pages */

function SectionPlaceholder({ page, theme, navigateTo }) {
  const descriptions = {
    'SQL Courses': 'Explore structured SQL courses and recommended learning paths.',
    'SQL Tutorials': 'Learn SQL concepts through easy, step-by-step tutorials.',
    'SQL Playground': 'Write, execute and improve your SQL queries in an interactive editor.',
    Challenges: 'Improve your SQL skills by solving topic-based challenges.',
    'Daily Challenge': 'Solve a new SQL problem and build a consistent practice habit.',
    'Practice Questions': 'Explore SQL questions organised by topic and difficulty.',
    'My Progress': 'Track your learning journey, completed lessons and practice performance.',
    Achievements: 'View milestones and achievements earned during your learning journey.',
    'Weekly / Monthly Progress': 'Review your learning activity over weekly and monthly periods.',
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
