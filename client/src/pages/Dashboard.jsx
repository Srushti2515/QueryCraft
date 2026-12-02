
import { useState } from 'react'
import {
  LayoutDashboard,
  BookOpen,
  Code2,
  Trophy,
  BarChart3,
  Settings,
  Search,
  Bell,
  Flame,
  Clock3,
  Target,
  ArrowUpRight,
  Play,
  ChevronRight,
  Database,
  Sparkles,
} from 'lucide-react'

const navigation = [
  { name: 'Dashboard', icon: LayoutDashboard },
  { name: 'Learn SQL', icon: BookOpen },
  { name: 'Practice', icon: Code2 },
  { name: 'Achievements', icon: Trophy },
  { name: 'Analytics', icon: BarChart3 },
]

const activities = [
  { title: 'SELECT Statement Basics', category: 'SQL Fundamentals', time: 'Today', status: 'Completed' },
  { title: 'Filtering with WHERE', category: 'SQL Practice', time: 'Yesterday', status: 'Completed' },
  { title: 'Understanding JOINs', category: 'SQL Fundamentals', time: 'Yesterday', status: 'In progress' },
]

function App() {
  const [activePage, setActivePage] = useState('Dashboard')

  return (
    <div className="min-h-screen bg-[#09090f] text-gray-100">
      <div className="flex min-h-screen">

        {/* Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-white/10 bg-[#0d0d16] p-5 md:flex md:flex-col">
          <div className="mb-12 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600">
              <Database size={22} />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-wide">QueryCraft</h1>
              <p className="text-xs text-gray-500">AI SQL Learning Platform</p>
            </div>
          </div>

          <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-gray-500">
            Workspace
          </p>

          <nav className="space-y-2">
            {navigation.map(({ name, icon: Icon }) => (
              <button
                key={name}
                onClick={() => setActivePage(name)}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                  activePage === name
                    ? 'bg-violet-600/20 text-violet-300'
                    : 'text-gray-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon size={19} />
                {name}
                {activePage === name && (
                  <span className="ml-auto h-2 w-2 rounded-full bg-violet-400" />
                )}
              </button>
            ))}
          </nav>

          <div className="mt-auto rounded-2xl border border-violet-500/20 bg-violet-500/10 p-4">
            <Sparkles className="mb-3 text-violet-400" size={22} />
            <h3 className="mb-1 text-sm font-semibold">AI SQL Assistant</h3>
            <p className="mb-3 text-xs leading-5 text-gray-400">
              Get hints and understand your SQL queries.
            </p>
            <button
              onClick={() => setActivePage('Practice')}
              className="text-xs font-semibold text-violet-300 hover:text-violet-200"
            >
              Explore assistant →
            </button>
          </div>

          <button
            onClick={() => setActivePage('Settings')}
            className="mt-5 flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-400 hover:bg-white/5 hover:text-white"
          >
            <Settings size={19} />
            Settings
          </button>
        </aside>

        {/* Main content */}
        <main className="min-w-0 flex-1 p-5 md:p-8">

          {/* Top bar */}
          <header className="mb-9 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm text-gray-500">Workspace / {activePage}</p>
              <h2 className="mt-1 text-xl font-semibold md:text-2xl">
                {activePage}
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <button className="hidden rounded-xl border border-white/10 p-3 text-gray-400 hover:bg-white/5 sm:block">
                <Search size={19} />
              </button>
              <button className="relative rounded-xl border border-white/10 p-3 text-gray-400 hover:bg-white/5">
                <Bell size={19} />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-violet-400" />
              </button>
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-600 font-semibold">
                S
              </div>
            </div>
          </header>

          {/* Welcome section */}
          <section className="mb-8 flex flex-col justify-between gap-5 rounded-2xl border border-violet-500/20 bg-gradient-to-r from-violet-950/70 to-[#171329] p-6 md:flex-row md:items-center md:p-8">
            <div>
              <p className="mb-2 text-sm text-violet-300">YOUR SQL JOURNEY STARTS HERE</p>
              <h2 className="text-2xl font-bold md:text-3xl">
                Welcome back, Learner! 👋
              </h2>
              <p className="mt-3 max-w-lg text-sm leading-6 text-gray-400">
                Build your SQL skills, solve real-world problems and track your learning progress.
              </p>
              <button
                onClick={() => setActivePage('Practice')}
                className="mt-5 flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold transition hover:bg-violet-500"
              >
                <Play size={16} fill="currentColor" />
                Continue Learning
              </button>
            </div>
            <div className="hidden h-32 w-32 items-center justify-center rounded-full border border-violet-400/20 bg-violet-500/10 md:flex">
              <Database size={65} className="text-violet-300" />
            </div>
          </section>

          {/* Statistics */}
          <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Problems Solved"
              value="24"
              subtitle="Practice questions"
              icon={Code2}
              color="text-violet-400"
            />
            <StatCard
              title="Learning Progress"
              value="68%"
              subtitle="Course completion"
              icon={Target}
              color="text-blue-400"
            />
            <StatCard
              title="Current Streak"
              value="5 Days"
              subtitle="Keep it going!"
              icon={Flame}
              color="text-orange-400"
            />
            <StatCard
              title="Study Time"
              value="12.5 hrs"
              subtitle="Total learning time"
              icon={Clock3}
              color="text-emerald-400"
            />
          </section>

          {/* Learning progress and quick practice */}
          <section className="mb-8 grid grid-cols-1 gap-5 xl:grid-cols-3">

            <div className="rounded-2xl border border-white/10 bg-[#11111c] p-6 xl:col-span-2">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h3 className="font-semibold">Learning Progress</h3>
                  <p className="mt-1 text-xs text-gray-500">Your SQL learning journey</p>
                </div>
                <span className="text-sm font-semibold text-violet-300">68%</span>
              </div>

              <div className="mb-6 h-2 overflow-hidden rounded-full bg-white/10">
                <div className="h-full w-[68%] rounded-full bg-violet-500" />
              </div>

              <div className="space-y-5">
                <ProgressItem title="SQL Fundamentals" progress={100} />
                <ProgressItem title="Filtering & Sorting" progress={80} />
                <ProgressItem title="Joins & Relationships" progress={45} />
                <ProgressItem title="Subqueries" progress={20} />
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#11111c] p-6">
              <div className="mb-5 flex items-center gap-2">
                <Sparkles size={19} className="text-violet-400" />
                <h3 className="font-semibold">Quick Practice</h3>
              </div>

              <p className="mb-5 text-sm leading-6 text-gray-400">
                Ready to test your SQL knowledge? Solve a question and improve your skills.
              </p>

              <div className="mb-5 rounded-xl border border-white/10 bg-[#09090f] p-4">
                <p className="text-xs text-violet-300">BEGINNER · SELECT</p>
                <p className="mt-2 text-sm font-medium">
                  Retrieve all records from the Students table.
                </p>
              </div>

              <button
                onClick={() => setActivePage('Practice')}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 py-3 text-sm font-semibold hover:bg-violet-500"
              >
                Start Practicing <ArrowUpRight size={17} />
              </button>
            </div>
          </section>

          {/* Recent activity */}
          <section className="rounded-2xl border border-white/10 bg-[#11111c] p-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="font-semibold">Recent Activity</h3>
                <p className="mt-1 text-xs text-gray-500">Your latest learning activities</p>
              </div>
              <button className="flex items-center gap-1 text-xs text-violet-300 hover:text-violet-200">
                View all <ChevronRight size={15} />
              </button>
            </div>

            <div className="space-y-4">
              {activities.map((activity) => (
                <div
                  key={activity.title}
                  className="flex flex-col justify-between gap-3 border-b border-white/5 pb-4 last:border-0 last:pb-0 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-medium">{activity.title}</p>
                    <p className="mt-1 text-xs text-gray-500">{activity.category}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs text-gray-500">{activity.time}</span>
                    <span className={`rounded-full px-3 py-1 text-xs ${
                      activity.status === 'Completed'
                        ? 'bg-emerald-500/10 text-emerald-400'
                        : 'bg-orange-500/10 text-orange-400'
                    }`}>
                      {activity.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <p className="mt-8 text-center text-xs text-gray-600">
            QueryCraft AI · Learn SQL. Practice. Improve.
          </p>
        </main>
      </div>
    </div>
  )
}

function StatCard({ title, value, subtitle, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#11111c] p-5 transition hover:border-violet-500/30">
      <div className="mb-5 flex items-center justify-between">
        <p className="text-sm text-gray-400">{title}</p>
        <Icon size={20} className={color} />
      </div>
      <h3 className="text-2xl font-bold">{value}</h3>
      <p className="mt-2 text-xs text-gray-500">{subtitle}</p>
    </div>
  )
}

function ProgressItem({ title, progress }) {
  return (
    <div>
      <div className="mb-2 flex justify-between text-sm">
        <span className="text-gray-300">{title}</span>
        <span className="text-gray-500">{progress}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-violet-500"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  )
}

export default App
