import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Clock3, GraduationCap } from 'lucide-react'
import SQLLessonContent from '../components/SQLLessonContent'

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '')

function DetailList({ title, items, theme }) {
  if (!items?.length) return null
  return (
    <section className={`rounded-xl border ${theme.surface} p-5`}>
      <h2 className={`text-sm font-semibold ${theme.text}`}>{title}</h2>
      <ul className={`mt-3 list-disc space-y-2 pl-5 text-xs leading-5 ${theme.muted}`}>
        {items.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </section>
  )
}

function SampleTable({ table, theme }) {
  return (
    <div className={`overflow-hidden rounded-xl border ${theme.border}`}>
      <div className={`${theme.surfaceAlt} px-4 py-3`}>
        <h3 className={`text-xs font-semibold ${theme.text}`}>{table.name}</h3>
        <p className={`mt-1 text-[11px] ${theme.muted}`}>{table.description}</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr>
              {table.columns.map((column) => (
                <th key={column.name} className={`border-t px-3 py-2 font-semibold ${theme.border} ${theme.text}`}>
                  <span>{column.name}</span><span className={`ml-2 font-normal ${theme.muted}`}>{column.type}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {row.map((cell, cellIndex) => (
                  <td key={`${rowIndex}-${cellIndex}`} className={`border-t px-3 py-2 ${theme.border} ${theme.muted}`}>
                    {cell === null ? 'NULL' : String(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function CourseDetails({ courseId, theme, onBack, onEnrollmentChanged }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const isLearningMode = searchParams.get('mode') === 'learn'
  const [course, setCourse] = useState(null)
  const [activeLessonId, setActiveLessonId] = useState(null)
  const [completedLessonIds, setCompletedLessonIds] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isJoining, setIsJoining] = useState(false)
  const [isCompletingLesson, setIsCompletingLesson] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    const loadCourse = async () => {
      setIsLoading(true)
      setError('')
      setCourse(null)
      try {
        const token = localStorage.getItem('querycraft_token')
        if (!token) throw new Error('Please log in again to view this course.')
        const detailUrl = `${API_BASE}/courses/${courseId}${isLearningMode ? '?mode=learn' : ''}`
        const response = await fetch(detailUrl, {
          headers: { Authorization: `Bearer ${token}` },
        })
        const data = await response.json()
        if (!response.ok || !data.success || !data.course) {
          throw new Error(data.message || 'Unable to load this course.')
        }
        if (active) {
          setCourse(data.course)
          setActiveLessonId(data.course.lessons?.[0]?.id || null)
          setCompletedLessonIds(data.course.completedLessonIds || [])
        }
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load this course.')
      } finally {
        if (active) setIsLoading(false)
      }
    }
    loadCourse()
    return () => { active = false }
  }, [courseId, reloadKey, isLearningMode])

  const modules = useMemo(() => {
    const grouped = new Map()
    for (const lesson of course?.lessons || []) {
      const title = lesson.module || lesson.category || 'Course Lessons'
      if (!grouped.has(title)) grouped.set(title, { title, lessons: [], topics: new Set() })
      const module = grouped.get(title)
      module.lessons.push(lesson)
      for (const topic of lesson.topics || []) module.topics.add(topic)
    }
    return [...grouped.values()].map((module) => ({ ...module, topics: [...module.topics] }))
  }, [course])

  const activeLesson = course?.lessons?.find((lesson) => String(lesson.id) === String(activeLessonId))
  const activeLessonIndex = course?.lessons?.findIndex((lesson) => String(lesson.id) === String(activeLessonId)) ?? -1
  const handleJoin = async () => {
    if (!course || isJoining) return
    setIsJoining(true)
    setError('')
    setSuccessMessage('')
    try {
      const token = localStorage.getItem('querycraft_token')
      if (!token) throw new Error('Please log in again to join this course.')
      const response = await fetch(`${API_BASE}/courses/${course.id}/enroll`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      })
      const data = await response.json()
      if (!response.ok || !data.success || !data.enrolled) {
        throw new Error(data.message || 'Unable to join this course.')
      }
      setCourse((current) => ({ ...current, isEnrolled: true }))
      setSuccessMessage(data.message || 'You have joined the course.')
      onEnrollmentChanged?.()
      setSearchParams({ mode: 'learn' })
    } catch (requestError) {
      setError(requestError.message || 'Unable to join this course.')
    } finally {
      setIsJoining(false)
    }
  }

  const continueLearning = () => setSearchParams({ mode: 'learn' })
  const showOverview = () => setSearchParams({})

  const markLessonComplete = async () => {
    if (!course || !activeLesson || !isLearningMode || isCompletingLesson) return
    setIsCompletingLesson(true)
    setError('')
    setSuccessMessage('')
    try {
      const token = localStorage.getItem('querycraft_token')
      if (!token) throw new Error('Please log in again to update your course progress.')
      const response = await fetch(
        `${API_BASE}/courses/${course.id}/lessons/${activeLesson.id}/complete`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({}),
        }
      )
      const data = await response.json()
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to save lesson progress.')
      }
      setCompletedLessonIds((current) => (
        current.some((id) => String(id) === String(activeLesson.id))
          ? current
          : [...current, String(activeLesson.id)]
      ))
      setCourse((current) => ({ ...current, isCompleted: data.courseCompleted }))
      setSuccessMessage(data.message)
      onEnrollmentChanged?.()
    } catch (requestError) {
      setError(requestError.message || 'Unable to save lesson progress.')
    } finally {
      setIsCompletingLesson(false)
    }
  }

  const displayDuration = (hours) => {
    const value = Number(hours)
    return Number.isFinite(value) && value > 0 ? `${value} ${value === 1 ? 'hour' : 'hours'}` : 'Duration not set'
  }

  if (isLoading) {
    return <div className={`rounded-xl border ${theme.surface} p-10 text-center`} role="status">Loading course details…</div>
  }
  if (error && !course) {
    return (
      <section className={`rounded-xl border ${theme.surface} p-8 text-center`}>
        <p className="text-sm text-rose-500" role="alert">{error}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-4">
          <button onClick={() => setReloadKey((key) => key + 1)} className="text-xs font-semibold text-[#2F8D85]">Try again</button>
          {isLearningMode && <button onClick={showOverview} className={`text-xs font-semibold ${theme.muted}`}>View course overview</button>}
        </div>
      </section>
    )
  }
  if (!course) return null

  const metadata = course.metadata || {}
  const topics = metadata.topicsCovered || []

  return (
    <div className="space-y-6">
      <button onClick={onBack} className={`flex items-center gap-2 text-xs font-semibold ${theme.muted}`}>
        <ArrowLeft size={15} /> Back to courses
      </button>

      <header className={`rounded-2xl border ${theme.surface} p-5 sm:p-8`}>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 text-[#2F8D85]">
              <GraduationCap size={18} />
              <span className="text-[10px] font-semibold uppercase tracking-wider">{isLearningMode ? 'Course Learning' : 'Course Overview'}</span>
            </div>
            <h1 className={`mt-3 text-2xl font-bold sm:text-3xl ${theme.text}`}>{course.title}</h1>
            {metadata.shortIntroduction && <p className={`mt-3 text-sm font-medium leading-6 ${theme.text}`}>{metadata.shortIntroduction}</p>}
            <p className={`mt-3 text-sm leading-6 ${theme.muted}`}>{course.description}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-md bg-[#E5F2EF] px-2.5 py-1 text-[10px] font-semibold text-[#286D68]">{course.difficulty}</span>
              <span className={`flex items-center gap-1 rounded-md border px-2.5 py-1 text-[10px] ${theme.border} ${theme.muted}`}><Clock3 size={12} />{displayDuration(course.estimatedHours)}</span>
              <span className={`flex items-center gap-1 rounded-md border px-2.5 py-1 text-[10px] ${theme.border} ${theme.muted}`}><BookOpen size={12} />{course.lessonCount} lessons</span>
            </div>
          </div>
          <div className="w-full lg:w-auto lg:min-w-52">
            <button
              onClick={isLearningMode ? showOverview : course.isEnrolled ? continueLearning : handleJoin}
              disabled={isJoining}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#286D68] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#205C57] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isJoining ? 'Joining…' : isLearningMode ? 'Course Overview' : course.isEnrolled ? 'Continue Learning' : 'Join Course'}
              {isLearningMode ? <ArrowLeft size={16} /> : course.isEnrolled ? <ArrowRight size={16} /> : <BookOpen size={16} />}
            </button>
            {course.isEnrolled && <p className={`mt-2 flex items-center justify-center gap-1 text-[11px] ${theme.muted}`}><CheckCircle2 size={13} className="text-[#2F8D85]" />Enrolled</p>}
            {course.isCompleted && <p className="mt-2 text-center text-[11px] font-semibold text-[#2F8D85]">Course completed</p>}
          </div>
        </div>
        {successMessage && <p className="mt-4 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs text-emerald-800" role="status">{successMessage}</p>}
        {error && <p className="mt-4 rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-700" role="alert">{error}</p>}
      </header>

      <section className={`rounded-xl border ${theme.surface} p-5`}>
        <h2 className={`text-sm font-semibold ${theme.text}`}>Course overview</h2>
        <p className={`mt-3 text-sm leading-6 ${theme.muted}`}>{course.description}</p>
        {topics.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{topics.map((topic) => <span key={topic} className={`rounded-md px-2.5 py-1 text-[10px] ${theme.surfaceAlt} ${theme.muted}`}>{topic}</span>)}</div>}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <DetailList title="What you will learn" items={metadata.learningOutcomes} theme={theme} />
        <DetailList title="Prerequisites" items={metadata.prerequisites} theme={theme} />
      </div>

      {!isLearningMode ? (
        <section id="course-syllabus" className={`rounded-xl border ${theme.surface} p-5 sm:p-6`}>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className={`text-lg font-bold ${theme.text}`}>Syllabus overview</h2>
              <p className={`mt-1 text-xs ${theme.muted}`}>A brief look at the modules and lessons in this course.</p>
            </div>
            <span className={`text-xs ${theme.muted}`}>{course.lessonCount} lessons</span>
          </div>
          {modules.length === 0 ? (
            <p className={`rounded-lg ${theme.surfaceAlt} p-4 text-xs ${theme.muted}`}>Syllabus details are not available yet.</p>
          ) : (
            <div className="space-y-3">
              {modules.map((module, moduleIndex) => (
                <section key={module.title} className={`rounded-xl border ${theme.border} p-4`}>
                  <h3 className={`text-sm font-semibold ${theme.text}`}>Module {moduleIndex + 1}: {module.title}</h3>
                  {module.topics.length > 0 && <p className={`mt-2 text-xs leading-5 ${theme.muted}`}>Topics: {module.topics.join(' · ')}</p>}
                  <ul className={`mt-3 list-disc space-y-1 pl-5 text-xs ${theme.muted}`}>
                    {module.lessons.map((lesson) => <li key={lesson.id}>{lesson.title}</li>)}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </section>
      ) : (
        <>
          <section id="course-syllabus" className={`scroll-mt-6 rounded-xl border ${theme.surface} p-5 sm:p-6`}>
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className={`text-lg font-bold ${theme.text}`}>Complete syllabus</h2>
                <p className={`mt-1 text-xs ${theme.muted}`}>Select a lesson to study its full material.</p>
              </div>
              <span className={`text-xs ${theme.muted}`}>{course.lessons.length} lessons</span>
            </div>
            {modules.length === 0 ? (
              <p className={`rounded-lg ${theme.surfaceAlt} p-4 text-xs ${theme.muted}`}>Lessons for this course have not been published yet.</p>
            ) : (
              <div className="space-y-4">
                {modules.map((module, moduleIndex) => (
                  <section key={module.title} className={`rounded-xl border ${theme.border}`}>
                    <div className={`${theme.surfaceAlt} p-4`}>
                      <h3 className={`text-sm font-semibold ${theme.text}`}>Module {moduleIndex + 1}: {module.title}</h3>
                      {module.topics.length > 0 && <p className={`mt-2 text-xs leading-5 ${theme.muted}`}>Topics: {module.topics.join(' · ')}</p>}
                    </div>
                    <div className="divide-y divide-slate-200/50">
                      {module.lessons.map((lesson) => (
                        <button
                          key={lesson.id}
                          onClick={() => {
                            setActiveLessonId(lesson.id)
                            document.getElementById('lesson-content')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                          }}
                          aria-current={String(activeLessonId) === String(lesson.id) ? 'step' : undefined}
                          className={`flex w-full items-center justify-between gap-4 px-4 py-3 text-left ${theme.hover}`}
                        >
                          <span>
                            <span className={`block text-xs font-medium ${theme.text}`}>{lesson.title}</span>
                            <span className={`mt-1 block text-[10px] ${theme.muted}`}>{lesson.durationMinutes} min · {(lesson.topics || []).join(', ')}</span>
                          </span>
                          <ArrowRight size={15} className={theme.muted} />
                        </button>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </section>

          {activeLesson && (
            <section id="lesson-content" className={`scroll-mt-6 rounded-xl border ${theme.surface} p-5 sm:p-7`}>
              <div className="mb-5 border-b pb-4">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#2F8D85]">Course Lesson</p>
                <h2 className={`mt-2 text-xl font-bold ${theme.text}`}>{activeLesson.title}</h2>
                <p className={`mt-1 text-xs ${theme.muted}`}>{activeLesson.module} · {activeLesson.durationMinutes} minutes</p>
              </div>
              <SQLLessonContent lesson={activeLesson} sampleTables={metadata.sampleTables || []} theme={theme} />
              {isLearningMode && (
                <div className={`mt-5 flex flex-col gap-3 border-t ${theme.border} pt-5 sm:flex-row sm:items-center sm:justify-between`}>
                  <p className={`flex items-center gap-2 text-xs ${theme.muted}`}>
                    {completedLessonIds.some((id) => String(id) === String(activeLesson.id))
                      ? <><CheckCircle2 size={15} className="text-[#2F8D85]" /> Lesson completed</>
                      : 'Mark this lesson complete to save your course progress.'}
                  </p>
                  <button
                    type="button"
                    onClick={markLessonComplete}
                    disabled={isCompletingLesson || completedLessonIds.some((id) => String(id) === String(activeLesson.id))}
                    className="rounded-lg bg-[#286D68] px-4 py-2.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isCompletingLesson
                      ? 'Saving…'
                      : completedLessonIds.some((id) => String(id) === String(activeLesson.id))
                        ? 'Completed'
                        : 'Mark lesson complete'}
                  </button>
                </div>
              )}
              <div className={`mt-7 flex items-center justify-between gap-3 border-t ${theme.border} pt-5`}>
                <button
                  onClick={() => setActiveLessonId(course.lessons[activeLessonIndex - 1]?.id)}
                  disabled={activeLessonIndex <= 0}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40 ${theme.border} ${theme.text}`}
                >
                  <ArrowLeft size={14} /> Previous lesson
                </button>
                <span className={`text-[10px] ${theme.muted}`}>Lesson {activeLessonIndex + 1} of {course.lessons.length}</span>
                <button
                  onClick={() => setActiveLessonId(course.lessons[activeLessonIndex + 1]?.id)}
                  disabled={activeLessonIndex >= course.lessons.length - 1}
                  className="flex items-center gap-2 rounded-lg bg-[#286D68] px-3 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next lesson <ArrowRight size={14} />
                </button>
              </div>
            </section>
          )}

          {metadata.sampleTables?.length > 0 && (
            <section className="space-y-4">
              <div>
                <h2 className={`text-lg font-bold ${theme.text}`}>Sample database tables</h2>
                <p className={`mt-1 text-xs ${theme.muted}`}>Shared records used across related course examples.</p>
              </div>
              <div className="grid gap-4 xl:grid-cols-2">
                {metadata.sampleTables.map((table) => <SampleTable key={table.name} table={table} theme={theme} />)}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}
