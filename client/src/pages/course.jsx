
import { useEffect, useMemo, useState } from 'react'
import {
  Search,
  Database,
  BookOpen,
  Clock3,
  ArrowRight,
  Filter,
  GraduationCap,
} from 'lucide-react'

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '')
const levels = ['All Levels', 'Beginner', 'Intermediate', 'Advanced']

export default function SQLCourses({ theme, onExploreCourse }) {
  const [courseData, setCourseData] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [search, setSearch] = useState('')
  const [level, setLevel] = useState('All Levels')

  useEffect(() => {
    let active = true
    const loadCourses = async () => {
      setIsLoading(true)
      setError('')
      try {
        const token = localStorage.getItem('querycraft_token')
        if (!token) throw new Error('Please log in again to browse courses.')
        const response = await fetch(`${API_BASE}/courses`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        const data = await response.json()
        if (!response.ok || !data.success || !Array.isArray(data.courses)) {
          throw new Error(data.message || 'Unable to load SQL courses.')
        }
        if (active) setCourseData(data.courses)
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load SQL courses.')
      } finally {
        if (active) setIsLoading(false)
      }
    }
    loadCourses()
    return () => { active = false }
  }, [reloadKey])

  const courses = useMemo(() => {
    const query = search.toLowerCase().trim()
    return courseData.filter((course) => {
      const topics = course.metadata?.topicsCovered?.join(' ') || ''
      const matchesSearch = `${course.title} ${course.description} ${topics}`
        .toLowerCase()
        .includes(query)
      const matchesLevel = level === 'All Levels' || course.difficulty === level

    return matchesSearch && matchesLevel;
    })
  }, [courseData, search, level])

  const enrolledCount = courseData.filter((course) => course.isEnrolled).length
  const completedCount = courseData.filter((course) => course.isCompleted).length
  const recommendedCourse = courseData.find((course) => course.metadata?.recommended)
  const summaryValue = (value) => isLoading ? '…' : error ? '—' : value

  return (
    <div className="space-y-7">

      {/* Page introduction */}
      <section>
        <div className="flex items-center gap-2 text-[#2F8D85]">
          <GraduationCap size={19} />
          <span className="text-xs font-semibold">LEARNING LIBRARY</span>
        </div>

        <h1 className={`mt-2 text-2xl font-bold ${theme.text}`}>
          Explore SQL Courses
        </h1>

        <p className={`mt-2 max-w-2xl text-sm leading-6 ${theme.muted}`}>
          Build your database knowledge through structured courses,
          practical examples and guided learning paths.
        </p>
      </section>

      {/* Learning summary */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryCard
          title="Available Courses"
          value={summaryValue(courseData.length)}
          theme={theme}
        />
        <SummaryCard
          title="Enrolled Courses"
          value={summaryValue(enrolledCount)}
          theme={theme}
        />
        <SummaryCard
          title="Completed Courses"
          value={summaryValue(completedCount)}
          theme={theme}
        />
      </section>

      {/* Recommended course banner */}
      {recommendedCourse && (
      <section className="relative overflow-hidden rounded-xl bg-[#193A50] p-6 text-white sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-2 -top-8 h-32 w-32 rounded-full border border-white/10" />

        <div className="relative max-w-xl">
          <span className="text-[10px] font-semibold tracking-widest text-[#A9D8D0]">
            RECOMMENDED LEARNING PATH
          </span>

          <h2 className="mt-3 text-xl font-bold sm:text-2xl">
            {recommendedCourse.title}
          </h2>

          <p className="mt-2 text-xs leading-6 text-[#D1DFE7]">
            {recommendedCourse.description}
          </p>

          <button
            onClick={() => onExploreCourse?.(recommendedCourse.id)}
            className="mt-5 flex items-center gap-2 rounded-lg bg-[#E3B66C] px-4 py-3 text-xs font-bold text-[#19324D] hover:bg-[#F0C982]"
          >
            Explore Course <ArrowRight size={15} />
          </button>
        </div>
      </section>
      )}

      {/* Search and filters */}
      <section className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className={`flex items-center gap-2 rounded-lg border ${theme.border} ${theme.surface} px-3 py-3 lg:w-80`}>
          <Search size={17} className={theme.muted} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search courses..."
            className={`w-full bg-transparent text-xs outline-none ${theme.text}`}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Filter size={16} className={theme.muted} />

          {levels.map((item) => (
            <button
              key={item}
              onClick={() => setLevel(item)}
              className={`rounded-lg border px-3 py-2 text-[11px] font-medium transition ${
                level === item
                  ? 'border-[#286D68] bg-[#286D68] text-white'
                  : `${theme.border} ${theme.muted} ${theme.surface}`
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </section>

      {/* Course catalog */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className={`text-base font-bold ${theme.text}`}>
            All Courses
          </h2>
          <span className={`text-xs ${theme.muted}`}>
            {courses.length} courses found
          </span>
        </div>

        {isLoading ? (
          <div className={`rounded-xl border ${theme.surface} p-10 text-center`} role="status">
            <p className={`text-sm ${theme.muted}`}>Loading courses…</p>
          </div>
        ) : error ? (
          <div className={`rounded-xl border ${theme.surface} p-10 text-center`}>
            <p className="text-sm text-rose-500" role="alert">{error}</p>
            <button onClick={() => setReloadKey((key) => key + 1)} className="mt-4 text-xs font-semibold text-[#2F8D85]">Try again</button>
          </div>
        ) : courses.length === 0 ? (
          <div className={`rounded-xl border ${theme.surface} p-10 text-center`}>
            <Search className={`mx-auto mb-3 ${theme.subtle}`} size={25} />
            <p className={`text-sm font-semibold ${theme.text}`}>
              No courses found
            </p>
            <p className={`mt-2 text-xs ${theme.muted}`}>
              Try another search or difficulty level.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3">
            {courses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                theme={theme}
                isEnrolled={course.isEnrolled}
                onStart={() => onExploreCourse?.(course.id)}
              />
            ))}
          </div>
        )}
      </section>

    </div>
  )
}

function SummaryCard({ title, value, theme }) {
  return (
    <div className={`rounded-xl border ${theme.surface} p-5`}>
      <p className={`text-xs ${theme.muted}`}>{title}</p>
      <h3 className={`mt-3 text-2xl font-bold ${theme.text}`}>
        {value}
      </h3>
    </div>
  )
}

function CourseCard({ course, theme, isEnrolled, onStart }) {
  return (
    <article className={`flex flex-col rounded-xl border ${theme.surface} p-5 transition hover:-translate-y-1 hover:shadow-lg`}>
      <div className="mb-5 flex items-center justify-between">
        <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#E5F2EF] text-[#286D68]">
          <Database size={22} />
        </div>

        {course.metadata?.recommended && (
          <span className="rounded-md bg-[#FFF3DE] px-2.5 py-1 text-[10px] font-semibold text-[#A7772D]">
            Recommended
          </span>
        )}
      </div>

      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#2F8D85]">
        SQL COURSE
      </p>

      <h3 className={`mt-2 text-base font-bold ${theme.text}`}>
        {course.title}
      </h3>

      <p className={`mt-2 min-h-12 text-xs leading-5 ${theme.muted}`}>
        {course.description}
      </p>

      {course.metadata?.topicsCovered?.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {course.metadata.topicsCovered.slice(0, 5).map((topic) => (
            <span key={topic} className={`rounded-md px-2 py-1 text-[10px] ${theme.surfaceAlt} ${theme.muted}`}>
              {topic}
            </span>
          ))}
        </div>
      )}

      <div className={`my-4 flex flex-wrap gap-3 border-y ${theme.border} py-3`}>
        <span className={`flex items-center gap-1.5 text-[10px] ${theme.muted}`}>
          <Clock3 size={13} /> {Number(course.estimatedHours)} hours
        </span>

        <span className={`flex items-center gap-1.5 text-[10px] ${theme.muted}`}>
          <BookOpen size={13} /> {course.lessonCount} lessons
        </span>
      </div>

      <div className="mb-4 flex items-center justify-between">
        <span className={`rounded-md px-2 py-1 text-[10px] font-medium ${
          course.difficulty === 'Beginner'
            ? 'bg-[#E5F2EF] text-[#28776F]'
            : course.difficulty === 'Intermediate'
              ? 'bg-[#EAF0FA] text-[#496D9A]'
              : 'bg-[#FFF0E8] text-[#B56E45]'
        }`}>
          {course.difficulty}
        </span>

        {isEnrolled && (
          <span className={`text-[10px] ${theme.muted}`}>
            Enrolled
          </span>
        )}
      </div>

      <button
        onClick={onStart}
        className="mt-auto flex w-full items-center justify-center gap-2 rounded-lg bg-[#286D68] py-3 text-xs font-semibold text-white transition hover:bg-[#205C57]"
      >
        Explore Course
        <ArrowRight size={15} />
      </button>
    </article>
  )
}
