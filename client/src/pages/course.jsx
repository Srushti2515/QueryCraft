
import { useMemo, useState } from 'react'
import {
  Search,
  Database,
  BookOpen,
  Clock3,
  Play,
  ArrowRight,
  CheckCircle2,
  Filter,
  GraduationCap,
} from 'lucide-react'

const courseData = [
  {
    id: 1,
    title: 'SQL Fundamentals',
    category: 'SQL Basics',
    level: 'Beginner',
    duration: '4 hours',
    lessons: 12,
    progress: 68,
    description: 'Learn database concepts, SQL syntax, SELECT statements and filtering.',
    topics: ['SELECT', 'WHERE', 'ORDER BY', 'LIMIT'],
    recommended: true,
  },
  {
    id: 2,
    title: 'SQL Joins and Relationships',
    category: 'SQL Queries',
    level: 'Intermediate',
    duration: '5 hours',
    lessons: 15,
    progress: 0,
    description: 'Understand relationships between tables and master different JOIN operations.',
    topics: ['INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'UNION'],
    recommended: true,
  },
  {
    id: 3,
    title: 'Advanced SQL Queries',
    category: 'Advanced SQL',
    level: 'Advanced',
    duration: '6 hours',
    lessons: 18,
    progress: 0,
    description: 'Explore subqueries, CTEs, window functions and complex SQL operations.',
    topics: ['Subqueries', 'CTE', 'Window Functions'],
    recommended: false,
  },
  {
    id: 4,
    title: 'SQL Aggregate Functions',
    category: 'SQL Basics',
    level: 'Beginner',
    duration: '3 hours',
    lessons: 9,
    progress: 0,
    description: 'Learn to summarize, group and analyse data using aggregate functions.',
    topics: ['COUNT', 'SUM', 'AVG', 'GROUP BY'],
    recommended: true,
  },
  {
    id: 5,
    title: 'Database Design and Normalization',
    category: 'Database Design',
    level: 'Intermediate',
    duration: '4 hours',
    lessons: 11,
    progress: 0,
    description: 'Learn relational database design, keys and normalization techniques.',
    topics: ['Keys', 'ER Model', '1NF', '2NF', '3NF'],
    recommended: false,
  },
  {
    id: 6,
    title: 'SQL Performance Optimization',
    category: 'Advanced SQL',
    level: 'Advanced',
    duration: '5 hours',
    lessons: 13,
    progress: 0,
    description: 'Understand indexes, query plans and techniques to improve SQL performance.',
    topics: ['Indexes', 'EXPLAIN', 'Optimization'],
    recommended: false,
  },
]

const levels = ['All Levels', 'Beginner', 'Intermediate', 'Advanced']

export default function SQLCourses({ theme, navigateTo }) {
  const [search, setSearch] = useState('')
  const [level, setLevel] = useState('All Levels')
  const [selectedCourse, setSelectedCourse] = useState(null)
  const [enrolled, setEnrolled] = useState([1])

 const courses = useMemo(() => {
  return courseData.filter((course) => {
    const matchesSearch =
      course.title.toLowerCase().includes(search.toLowerCase()) ||
      course.description.toLowerCase().includes(search.toLowerCase());

    const matchesLevel =
      level === 'All Levels' || course.level === level;

    return matchesSearch && matchesLevel;
  });
}, [search, level]);

  const startCourse = (course) => {
    setEnrolled((previous) =>
      previous.includes(course.id)
        ? previous
        : [...previous, course.id]
    )
    setSelectedCourse(course)
  }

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
          value={courseData.length}
          theme={theme}
        />
        <SummaryCard
          title="Enrolled Courses"
          value={enrolled.length}
          theme={theme}
        />
        <SummaryCard
          title="Completed Courses"
          value="0"
          theme={theme}
        />
      </section>

      {/* Recommended course banner */}
      <section className="relative overflow-hidden rounded-xl bg-[#193A50] p-6 text-white sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-2 -top-8 h-32 w-32 rounded-full border border-white/10" />

        <div className="relative max-w-xl">
          <span className="text-[10px] font-semibold tracking-widest text-[#A9D8D0]">
            RECOMMENDED LEARNING PATH
          </span>

          <h2 className="mt-3 text-xl font-bold sm:text-2xl">
            Start with SQL Fundamentals
          </h2>

          <p className="mt-2 text-xs leading-6 text-[#D1DFE7]">
            Begin with the basics and gradually move towards advanced
            database querying and optimization.
          </p>

          <button
            onClick={() => startCourse(courseData[0])}
            className="mt-5 flex items-center gap-2 rounded-lg bg-[#E3B66C] px-4 py-3 text-xs font-bold text-[#19324D] hover:bg-[#F0C982]"
          >
            Explore Course <ArrowRight size={15} />
          </button>
        </div>
      </section>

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

        {courses.length === 0 ? (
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
                isEnrolled={enrolled.includes(course.id)}
                onStart={() => startCourse(course)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Course details dialog */}
      {selectedCourse && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
          <div className={`w-full max-w-lg rounded-2xl border ${theme.surface} p-6 shadow-2xl`}>
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold tracking-widest text-[#2F8D85]">
                  COURSE DETAILS
                </span>
                <h2 className={`mt-2 text-xl font-bold ${theme.text}`}>
                  {selectedCourse.title}
                </h2>
              </div>

              <button
                onClick={() => setSelectedCourse(null)}
                className={`rounded-lg px-3 py-2 text-xs ${theme.hover} ${theme.muted}`}
              >
                Close
              </button>
            </div>

            <p className={`text-sm leading-6 ${theme.muted}`}>
              {selectedCourse.description}
            </p>

            <div className="my-5 grid grid-cols-2 gap-3">
              <div className={`rounded-lg p-3 ${theme.surfaceAlt}`}>
                <Clock3 size={17} className="mb-2 text-[#2F8D85]" />
                <p className={`text-xs ${theme.muted}`}>Duration</p>
                <p className={`mt-1 text-sm font-semibold ${theme.text}`}>
                  {selectedCourse.duration}
                </p>
              </div>

              <div className={`rounded-lg p-3 ${theme.surfaceAlt}`}>
                <BookOpen size={17} className="mb-2 text-[#2F8D85]" />
                <p className={`text-xs ${theme.muted}`}>Lessons</p>
                <p className={`mt-1 text-sm font-semibold ${theme.text}`}>
                  {selectedCourse.lessons} lessons
                </p>
              </div>
            </div>

            <p className={`mb-3 text-xs font-semibold ${theme.text}`}>
              Topics covered
            </p>

            <div className="mb-6 flex flex-wrap gap-2">
              {selectedCourse.topics.map((topic) => (
                <span
                  key={topic}
                  className="rounded-md bg-[#E5F2EF] px-3 py-2 text-[11px] font-medium text-[#286D68]"
                >
                  {topic}
                </span>
              ))}
            </div>

            <button
              onClick={() => {
                setSelectedCourse(null)
                navigateTo('SQL Tutorials')
              }}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#286D68] py-3 text-xs font-semibold text-white hover:bg-[#205C57]"
            >
              Start Learning <Play size={15} />
            </button>
          </div>
        </div>
      )}

      <p className={`text-center text-[10px] ${theme.subtle}`}>
        Course catalog currently uses sample content for the frontend prototype.
      </p>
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

        {course.recommended && (
          <span className="rounded-md bg-[#FFF3DE] px-2.5 py-1 text-[10px] font-semibold text-[#A7772D]">
            Recommended
          </span>
        )}
      </div>

      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#2F8D85]">
        {course.category}
      </p>

      <h3 className={`mt-2 text-base font-bold ${theme.text}`}>
        {course.title}
      </h3>

      <p className={`mt-2 min-h-12 text-xs leading-5 ${theme.muted}`}>
        {course.description}
      </p>

      <div className={`my-4 flex flex-wrap gap-3 border-y ${theme.border} py-3`}>
        <span className={`flex items-center gap-1.5 text-[10px] ${theme.muted}`}>
          <Clock3 size={13} /> {course.duration}
        </span>

        <span className={`flex items-center gap-1.5 text-[10px] ${theme.muted}`}>
          <BookOpen size={13} /> {course.lessons} lessons
        </span>
      </div>

      <div className="mb-4 flex items-center justify-between">
        <span className={`rounded-md px-2 py-1 text-[10px] font-medium ${
          course.level === 'Beginner'
            ? 'bg-[#E5F2EF] text-[#28776F]'
            : course.level === 'Intermediate'
              ? 'bg-[#EAF0FA] text-[#496D9A]'
              : 'bg-[#FFF0E8] text-[#B56E45]'
        }`}>
          {course.level}
        </span>

        {course.progress > 0 && (
          <span className={`text-[10px] ${theme.muted}`}>
            {course.progress}% completed
          </span>
        )}
      </div>

      {course.progress > 0 && (
        <div className={`mb-4 h-1.5 overflow-hidden rounded-full ${theme.progressBg}`}>
          <div
            className="h-full rounded-full bg-[#36A6A0]"
            style={{ width: `${course.progress}%` }}
          />
        </div>
      )}

      <button
        onClick={onStart}
        className="mt-auto flex w-full items-center justify-center gap-2 rounded-lg bg-[#286D68] py-3 text-xs font-semibold text-white transition hover:bg-[#205C57]"
      >
        {isEnrolled ? 'Continue Learning' : 'Explore Course'}
        <ArrowRight size={15} />
      </button>
    </article>
  )
}
