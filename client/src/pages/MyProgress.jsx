import { useMemo, useState } from 'react'
import {
  Activity,
  Award,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Code2,
  Flame,
  GraduationCap,
  Target,
  TrendingUp,
} from 'lucide-react'
import AchievementBadges from './Achievements'
import useDashboardProgress from '../hooks/useDashboardProgress'

const EMPTY_ACTIVITY_DATES = []

const dateKey = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const parseDateKey = (value) => {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

const addDays = (value, amount) => {
  const date = parseDateKey(value)
  date.setDate(date.getDate() + amount)
  return dateKey(date)
}

const formatDate = (value, options = { month: 'short', day: 'numeric', year: 'numeric' }) => {
  if (!value) return 'Date unavailable'
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? parseDateKey(value)
    : new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date unavailable'
  return date.toLocaleDateString(undefined, options)
}

function getStreaks(activityDates) {
  const activeDates = new Set(activityDates)
  const sortedDates = [...activeDates].sort()
  let longest = 0
  let sequence = 0
  let previousDate = null

  sortedDates.forEach((value) => {
    const currentDay = Date.parse(`${value}T00:00:00Z`)
    const previousDay = previousDate
      ? Date.parse(`${previousDate}T00:00:00Z`)
      : null

    sequence =
      previousDay !== null && currentDay - previousDay === 86400000
        ? sequence + 1
        : 1
    longest = Math.max(longest, sequence)
    previousDate = value
  })

  const today = dateKey(new Date())
  const startingDate = activeDates.has(today)
    ? today
    : activeDates.has(addDays(today, -1))
      ? addDays(today, -1)
      : null
  let current = 0
  let cursor = startingDate

  while (cursor && activeDates.has(cursor)) {
    current += 1
    cursor = addDays(cursor, -1)
  }

  return { current, longest }
}

function buildActivitySeries(activityByDate, period) {
  const records = new Map(
    activityByDate.map((record) => [record.date, record])
  )
  const today = new Date()
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const length =
    period === 'Week'
      ? 7
      : new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate()
  if (period === 'Week') start.setDate(start.getDate() - 6)
  else start.setDate(1)

  const days = Array.from({ length }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    const key = dateKey(date)
    const record = records.get(key)
    return {
      date: key,
      label:
        period === 'Week'
          ? date.toLocaleDateString(undefined, { weekday: 'short' })
          : String(date.getDate()),
      submissions: record?.submissions ?? 0,
      correct: record?.correct ?? 0,
    }
  })

  if (period === 'Week') return days

  const firstDayOffset = (start.getDay() + 6) % 7
  const weekCount = Math.ceil((firstDayOffset + length) / 7)
  return Array.from({ length: weekCount }, (_, weekIndex) => {
    const weekDays = days.filter(
      (_, index) => Math.floor((firstDayOffset + index) / 7) === weekIndex
    )
    return {
      date: weekDays[0]?.date,
      label: `Week ${weekIndex + 1}`,
      submissions: weekDays.reduce((total, day) => total + day.submissions, 0),
      correct: weekDays.reduce((total, day) => total + day.correct, 0),
    }
  })
}

function MyProgress({ isDark = false }) {
  const { progress, loading, error } = useDashboardProgress()
  const [period, setPeriod] = useState('Week')
  const [calendarMonth, setCalendarMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  )

  const theme = isDark
    ? {
        card: 'border-[#293846] bg-[#172431]',
        muted: 'text-[#9AAAB8]',
        secondary: 'bg-[#223443]',
        track: 'bg-[#30404E]',
      }
    : {
        card: 'border-[#E1E7EC] bg-white',
        muted: 'text-[#718096]',
        secondary: 'bg-[#EDF2F5]',
        track: 'bg-[#E9EEF2]',
      }

  const activitySeries = useMemo(
    () => buildActivitySeries(progress?.activityByDate ?? [], period),
    [progress, period]
  )
  const activityDates = progress?.activityDates ?? EMPTY_ACTIVITY_DATES
  const streaks = useMemo(() => getStreaks(activityDates), [activityDates])
  const summary = progress?.summary
  const activityTotal = activitySeries.reduce(
    (total, day) => total + day.submissions,
    0
  )
  const maxActivity = Math.max(
    1,
    ...activitySeries.map((day) => day.submissions)
  )

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold">My Progress</h1>
        <p className={`mt-1 text-sm ${theme.muted}`}>
          Your practice, learning activity, and achievements in one place.
        </p>
      </header>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          Progress could not be loaded. {error}
        </div>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          icon={<Code2 size={20} />}
          title="Questions attempted"
          value={loading ? '…' : summary?.totalQuestionsAttempted ?? '—'}
          subtitle="Distinct questions with a submission"
          accent="#477DA8"
          theme={theme}
        />
        <StatCard
          icon={<Code2 size={20} />}
          title="Questions solved"
          value={loading ? '…' : summary?.totalQuestionsSolved ?? '—'}
          subtitle="Distinct questions with a correct submission"
          accent="#477DA8"
          theme={theme}
        />
        <StatCard
          icon={<Target size={20} />}
          title="Success rate"
          value={
            loading
              ? '…'
              : summary
                ? `${summary.accuracy ?? 0}%`
                : '—'
          }
          subtitle={
            summary
              ? summary.totalSubmissions === 0
                ? 'No submissions yet'
                : `${summary.correctSubmissions} successful of ${summary.totalSubmissions} submissions`
              : 'Based on recorded submissions'
          }
          accent="#D6A65D"
          theme={theme}
        />
        <StatCard
          icon={<Award size={20} />}
          title="Total points"
          value={loading ? '…' : summary?.totalPoints ?? '—'}
          subtitle="Points recorded on submissions"
          accent="#8B7DB8"
          theme={theme}
        />
        <StatCard
          icon={<GraduationCap size={20} />}
          title="Courses completed"
          value={
            loading
              ? '…'
              : summary
                ? `${summary.coursesCompleted} / ${summary.coursesEnrolled}`
                : '—'
          }
          subtitle="Completed of enrolled courses"
          accent="#2F7D78"
          theme={theme}
        />
      </section>

      <section className={`rounded-2xl border p-5 sm:p-6 ${theme.card}`}>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Activity size={20} className="text-[#2F7D78]" />
              <h2 className="text-lg font-semibold">Practice activity</h2>
            </div>
            <p className={`mt-1 text-sm ${theme.muted}`}>
              Submission attempts recorded {period === 'Week' ? 'over the last 7 days' : 'this month'}.
            </p>
          </div>
          <div className={`flex w-fit rounded-xl p-1 ${theme.secondary}`}>
            {['Week', 'Month'].map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={period === item}
                onClick={() => setPeriod(item)}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  period === item
                    ? 'bg-[#19324D] text-white shadow-sm'
                    : theme.muted
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 flex items-center gap-3">
          <span className="text-3xl font-bold">
            {loading ? '…' : progress ? activityTotal : '—'}
          </span>
          <span className={`text-sm ${theme.muted}`}>
            submissions in this {period.toLowerCase()} view
          </span>
        </div>

        {loading ? (
          <p className={`mt-6 text-sm ${theme.muted}`}>Loading activity…</p>
        ) : progress ? (
          <div className="mt-6 overflow-x-auto pb-2">
            <div
              className={`flex h-52 min-w-[560px] items-end justify-between gap-3 ${
                period === 'Month' ? 'sm:min-w-0' : ''
              }`}
            >
              {activitySeries.map((item) => (
                <div
                  key={item.date}
                  className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                >
                  <span className={`text-[10px] ${theme.muted}`}>
                    {item.submissions}
                  </span>
                  <div className={`flex h-36 w-full max-w-14 items-end overflow-hidden rounded-t-md ${theme.track}`}>
                    <div
                      className="w-full rounded-t-md bg-[#2F7D78] transition-all"
                      style={{
                        height: `${(item.submissions / maxActivity) * 100}%`,
                      }}
                      title={`${item.submissions} submissions, ${item.correct} correct`}
                    />
                  </div>
                  <span className={`text-[10px] ${theme.muted}`}>
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
        {!loading && progress && activityTotal === 0 ? (
          <p className={`mt-2 text-xs ${theme.muted}`}>
            No submissions were recorded during this period.
          </p>
        ) : null}
      </section>

      <RecentActivity
        items={progress?.recentActivity ?? []}
        loading={loading}
        error={error}
        theme={theme}
      />

      <section className="grid gap-4 xl:grid-cols-2">
        <CourseProgress
          courses={progress?.courses ?? []}
          summary={summary}
          loading={loading}
          error={error}
          theme={theme}
        />
        <PerformanceList
          title="Topic-wise performance"
          items={progress?.topicPerformance ?? []}
          loading={loading}
          error={error}
          theme={theme}
        />
        <PerformanceList
          title="Difficulty-wise performance"
          items={progress?.difficultyPerformance ?? []}
          loading={loading}
          error={error}
          theme={theme}
        />
        <ConsistencyCard
          activeDates={activityDates}
          streaks={streaks}
          loading={loading}
          error={error}
          theme={theme}
        />
      </section>

      <AchievementBadges
        isDark={isDark}
        achievements={progress?.achievements ?? []}
        loading={loading}
        error={error}
        compact
      />

      <Milestones
        milestones={progress?.milestones ?? []}
        loading={loading}
        error={error}
        theme={theme}
      />

      <PracticeCalendar
        month={calendarMonth}
        onMonthChange={setCalendarMonth}
        activeDates={activityDates}
        loading={loading}
        error={error}
        theme={theme}
      />
    </div>
  )
}

function RecentActivity({ items, loading, error, theme }) {
  return (
    <section className={`rounded-2xl border p-5 sm:p-6 ${theme.card}`}>
      <div className="flex items-center gap-2">
        <Activity size={20} className="text-[#2F7D78]" />
        <h2 className="text-lg font-semibold">Recent learning activity</h2>
      </div>
      <p className={`mt-1 text-sm ${theme.muted}`}>
        Recent submissions, course events, achievements, and completed learning activities.
      </p>
      {loading ? (
        <p className={`mt-5 text-sm ${theme.muted}`} role="status">Loading recent activity…</p>
      ) : error ? (
        <p className={`mt-5 text-sm ${theme.muted}`}>Recent activity is unavailable while progress data cannot be loaded.</p>
      ) : items.length ? (
        <ol className="mt-5 divide-y divide-slate-200/70 dark:divide-slate-700/70">
          {items.map((item, index) => (
            <li
              key={`${item.type}-${item.happenedAt}-${item.title}-${index}`}
              className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-start gap-3">
                <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${theme.secondary}`}>
                  {item.status === 'Solved' || item.status === 'Completed' || item.status === 'Earned'
                    ? <CheckCircle2 size={16} className="text-[#2F7D78]" />
                    : <Activity size={16} className="text-[#477DA8]" />}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{item.title}</p>
                  <p className={`mt-0.5 text-xs ${theme.muted}`}>{item.description}</p>
                </div>
              </div>
              <div className={`flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 pl-11 text-xs ${theme.muted} sm:pl-0 sm:text-right`}>
                <span className={item.status === 'Solved' || item.status === 'Completed' || item.status === 'Earned' ? 'font-semibold text-[#2F7D78]' : ''}>
                  {item.status}
                </span>
                {Number(item.points) > 0 && <span>+{item.points} points</span>}
                <time dateTime={item.happenedAt}>
                  {formatDate(item.happenedAt, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                </time>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className={`mt-5 rounded-xl p-4 text-sm ${theme.secondary} ${theme.muted}`}>
          No learning activity yet. Submit a practice answer or join a course to see your activity here.
        </p>
      )}
    </section>
  )
}

function StatCard({ icon, title, value, subtitle, accent, theme }) {
  return (
    <article className={`rounded-2xl border p-5 ${theme.card}`}>
      <div
        className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl"
        style={{ backgroundColor: `${accent}20`, color: accent }}
      >
        {icon}
      </div>
      <p className={`text-sm ${theme.muted}`}>{title}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
      <p className={`mt-1 text-xs ${theme.muted}`}>{subtitle}</p>
    </article>
  )
}

function CourseProgress({ courses, summary, loading, error, theme }) {
  const completionRate =
    summary?.coursesEnrolled > 0
      ? Math.round((summary.coursesCompleted / summary.coursesEnrolled) * 100)
      : null

  return (
    <section className={`rounded-2xl border p-5 sm:p-6 ${theme.card}`}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Course completion</h2>
          <p className={`mt-1 text-sm ${theme.muted}`}>
            Recorded course enrollments and completions.
          </p>
        </div>
        <BookOpen size={21} className="text-[#2F7D78]" />
      </div>
      {completionRate !== null ? (
        <>
          <div className="mt-5 flex justify-between text-sm">
            <span className={theme.muted}>Completed courses</span>
            <span className="font-semibold">{completionRate}%</span>
          </div>
          <div
            className={`mt-2 h-2 overflow-hidden rounded-full ${theme.track}`}
            role="progressbar"
            aria-label="Course completion"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={completionRate}
          >
            <div
              className="h-full rounded-full bg-[#2F7D78]"
              style={{ width: `${completionRate}%` }}
            />
          </div>
        </>
      ) : null}
      {loading ? (
        <p className={`mt-5 text-sm ${theme.muted}`}>Loading course records…</p>
      ) : error ? (
        <p className={`mt-5 text-sm ${theme.muted}`}>
          Course records are unavailable while progress data cannot be loaded.
        </p>
      ) : courses.length ? (
        <div className="mt-5 space-y-3">
          {courses.map((course) => (
            <div
              key={course.id}
              className={`flex items-center justify-between gap-3 rounded-xl p-3 ${theme.secondary}`}
            >
              <span className="text-sm font-medium">{course.title}</span>
              <span
                className={`flex shrink-0 items-center gap-1.5 text-xs font-semibold ${
                  course.completedAt ? 'text-[#2F7D78]' : theme.muted
                }`}
              >
                {course.completedAt ? <CheckCircle2 size={15} /> : null}
                {course.completedAt ? 'Completed' : 'In progress'}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className={`mt-5 text-sm ${theme.muted}`}>
          No course enrollment records are available.
        </p>
      )}
    </section>
  )
}

function PerformanceList({ title, items, loading, error, theme }) {
  return (
    <section className={`rounded-2xl border p-5 sm:p-6 ${theme.card}`}>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className={`mt-1 text-sm ${theme.muted}`}>
        Accuracy is calculated from recorded submissions.
      </p>
      {loading ? (
        <p className={`mt-5 text-sm ${theme.muted}`}>Loading performance…</p>
      ) : error ? (
        <p className={`mt-5 text-sm ${theme.muted}`}>
          Performance records are unavailable while progress data cannot be loaded.
        </p>
      ) : items.length ? (
        <div className="mt-5 space-y-5">
          {items.map((item) => (
            <div key={item.label}>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium">{item.label}</span>
                <span className="text-xs">
                  {item.accuracy}% · {item.correct}/{item.submissions} correct
                </span>
              </div>
              <div
                className={`h-2 overflow-hidden rounded-full ${theme.track}`}
                role="progressbar"
                aria-label={`${item.label} accuracy`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={item.accuracy}
              >
                <div
                  className={`h-full rounded-full ${
                    item.accuracy >= 80
                      ? 'bg-[#2F7D78]'
                      : item.accuracy >= 50
                        ? 'bg-[#D6A65D]'
                        : 'bg-[#C77D70]'
                  }`}
                  style={{ width: `${item.accuracy}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className={`mt-5 text-sm ${theme.muted}`}>
          No performance records are available yet.
        </p>
      )}
    </section>
  )
}

function ConsistencyCard({ activeDates, streaks, loading, error, theme }) {
  return (
    <section className={`rounded-2xl border p-5 sm:p-6 ${theme.card}`}>
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-orange-500/10 p-3 text-orange-500">
          <Flame size={23} />
        </div>
        <div>
          <h2 className="font-semibold">Consistency tracker</h2>
          <p className={`mt-1 text-xs ${theme.muted}`}>
            Calculated from recorded learning and submission dates.
          </p>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-3">
        <ConsistencyStat
          label="Active days"
          value={loading ? '…' : error ? '—' : activeDates.length}
          theme={theme}
        />
        <ConsistencyStat
          label="Current streak"
          value={loading ? '…' : error ? '—' : `${streaks.current} days`}
          theme={theme}
        />
        <ConsistencyStat
          label="Longest streak"
          value={loading ? '…' : error ? '—' : `${streaks.longest} days`}
          theme={theme}
        />
      </div>
    </section>
  )
}

function ConsistencyStat({ label, value, theme }) {
  return (
    <div className={`rounded-xl p-3 ${theme.secondary}`}>
      <p className="text-lg font-bold sm:text-xl">{value}</p>
      <p className={`mt-1 text-[11px] ${theme.muted}`}>{label}</p>
    </div>
  )
}

function Milestones({ milestones, loading, error, theme }) {
  return (
    <section className={`rounded-2xl border p-5 sm:p-6 ${theme.card}`}>
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-[#2F7D78]/10 p-3 text-[#2F7D78]">
          <TrendingUp size={21} />
        </div>
        <div>
          <h2 className="font-semibold">Learning milestones</h2>
          <p className={`mt-1 text-sm ${theme.muted}`}>
            Course completions, earned badges, and logged learning events.
          </p>
        </div>
      </div>
      {loading ? (
        <p className={`mt-5 text-sm ${theme.muted}`}>Loading milestones…</p>
      ) : error ? (
        <p className={`mt-5 text-sm ${theme.muted}`}>
          Milestones are unavailable while progress data cannot be loaded.
        </p>
      ) : milestones.length ? (
        <ol className="mt-5 space-y-3">
          {milestones.map((milestone, index) => (
            <li
              key={`${milestone.type}-${milestone.title}-${milestone.happenedAt}-${index}`}
              className="flex items-center gap-3"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2F7D78]/10 text-[#2F7D78]">
                <CheckCircle2 size={17} />
              </span>
              <span className="min-w-0 flex-1 text-sm font-medium">
                {milestone.title}
              </span>
              <time className={`shrink-0 text-xs ${theme.muted}`}>
                {formatDate(milestone.happenedAt)}
              </time>
            </li>
          ))}
        </ol>
      ) : (
        <p className={`mt-5 text-sm ${theme.muted}`}>
          No completed milestones or learning events have been recorded.
        </p>
      )}
    </section>
  )
}

function PracticeCalendar({
  month,
  onMonthChange,
  activeDates,
  loading,
  error,
  theme,
}) {
  const today = new Date()
  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const firstWeekday = (new Date(year, monthIndex, 1).getDay() + 6) % 7
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const activeDateSet = new Set(activeDates)
  const isCurrentMonth =
    year === today.getFullYear() && monthIndex === today.getMonth()
  const activeDayCount = Array.from(
    { length: daysInMonth },
    (_, index) => index + 1
  ).filter((day) =>
    activeDateSet.has(dateKey(new Date(year, monthIndex, day)))
  ).length
  const monthTitle = month.toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  })
  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  const days = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ]

  const shiftMonth = (amount) => {
    onMonthChange(new Date(year, monthIndex + amount, 1))
  }

  return (
    <section className={`rounded-2xl border p-5 sm:p-6 ${theme.card}`}>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[#2F7D78]/10 p-3 text-[#2F7D78]">
            <CalendarDays size={21} />
          </div>
          <div>
            <h2 className="text-lg font-semibold">Practice Activity Calendar</h2>
            <p className={`mt-1 text-sm ${theme.muted}`}>
              Days with recorded learning or submission activity.
            </p>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
            className={`rounded-lg px-3 py-2 ${theme.secondary} ${theme.muted}`}
          >
            ‹
          </button>
          <span className="min-w-32 text-center text-sm font-semibold">
            {monthTitle}
          </span>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="Next month"
            disabled={isCurrentMonth}
            className={`rounded-lg px-3 py-2 ${theme.secondary} ${theme.muted} disabled:cursor-not-allowed disabled:opacity-40`}
          >
            ›
          </button>
        </div>
      </div>

      {loading || error ? (
        <p className={`mt-5 text-sm ${theme.muted}`}>
          {loading
            ? 'Loading activity dates…'
            : 'Calendar activity is unavailable while progress data cannot be loaded.'}
        </p>
      ) : (
        <div className="mt-5 grid grid-cols-7 gap-2">
          {weekdays.map((day) => (
            <span
              key={day}
              className={`py-1 text-center text-[11px] font-medium ${theme.muted}`}
            >
              {day}
            </span>
          ))}
          {days.map((day, index) => {
            if (!day) {
              return <span key={`empty-${index}`} aria-hidden="true" />
            }

            const currentDate = new Date(year, monthIndex, day)
            const key = dateKey(currentDate)
            const isActive = activeDateSet.has(key)
            const isFuture = currentDate > new Date(
              today.getFullYear(),
              today.getMonth(),
              today.getDate()
            )
            const inactiveStyle = `${theme.secondary} ${theme.muted}`

            return (
              <span
                key={key}
                title={`${formatDate(key, { month: 'long', day: 'numeric', year: 'numeric' })}: ${
                  isActive ? 'activity recorded' : 'no activity recorded'
                }`}
                aria-label={`${formatDate(key, { month: 'long', day: 'numeric', year: 'numeric' })}${
                  isActive ? ', activity recorded' : ', no activity recorded'
                }`}
                className={`flex aspect-square items-center justify-center rounded-lg text-xs ${
                  isFuture
                    ? `${theme.secondary} ${theme.muted} opacity-40`
                    : isActive
                      ? 'bg-[#2F7D78] text-white'
                      : inactiveStyle
                }`}
              >
                {day}
              </span>
            )
          })}
        </div>
      )}

      {!loading && !error ? (
        <div className={`mt-4 flex flex-wrap items-center justify-between gap-2 text-xs ${theme.muted}`}>
          <span>{activeDayCount} active days this month</span>
          <span className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-[#2F7D78]" />
            Activity recorded
          </span>
        </div>
      ) : null}
    </section>
  )
}

export default MyProgress
