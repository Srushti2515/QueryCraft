
import { useEffect, useMemo, useState } from 'react'
import {
  Search,
  Code2,
  Clock3,
  CheckCircle2,
  Circle,
  Filter,
  ArrowUpRight,
  ListChecks,
  X,
} from 'lucide-react'

const difficulties = ['All', 'Easy', 'Medium', 'Hard']

function PracticeQuestions({
  isDark,
  onSelectQuestion,
  onQuestionsLoaded,
}) {
  const [questions, setQuestions] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [search, setSearch] = useState('')
  const [difficulty, setDifficulty] = useState('All')
  const [topic, setTopic] = useState('All Topics')
  const [status, setStatus] = useState('All')

  useEffect(() => {
    let isCurrent = true

    const loadQuestions = async () => {
      setIsLoading(true)
      setLoadError('')

      try {
        const token = localStorage.getItem('querycraft_token')
        if (!token) throw new Error('Please log in again to load practice questions.')

        const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '')
        const response = await fetch(`${apiUrl}/questions`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        const data = await response.json()

        if (!response.ok || !data.success) {
          throw new Error(data.message || 'Unable to load practice questions.')
        }
        if (!Array.isArray(data.questions)) {
          throw new Error('The practice questions response was invalid.')
        }

        if (isCurrent) {
          setQuestions(data.questions)
          onQuestionsLoaded?.(data.questions)
        }
      } catch (error) {
        if (isCurrent) setLoadError(error.message || 'Unable to load practice questions.')
      } finally {
        if (isCurrent) setIsLoading(false)
      }
    }

    loadQuestions()
    return () => { isCurrent = false }
  }, [reloadKey, onQuestionsLoaded])

  const topics = useMemo(
    () => ['All Topics', ...new Set(questions.map((question) => question.topic).filter(Boolean))],
    [questions]
  )

  const theme = {
    surface: isDark
      ? 'bg-[#182936] border-[#2B3D4B]'
      : 'bg-white border-[#E5EBEF]',
    surfaceAlt: isDark ? 'bg-[#1E303E]' : 'bg-[#F1F6F5]',
    text: isDark ? 'text-[#E8EEF3]' : 'text-[#19324D]',
    muted: isDark ? 'text-[#A0B0BD]' : 'text-[#657786]',
    subtle: isDark ? 'text-[#758896]' : 'text-[#91A0AB]',
    border: isDark ? 'border-[#2B3D4B]' : 'border-[#E5EBEF]',
    input: isDark
      ? 'bg-[#182936] border-[#344957] text-[#E8EEF3]'
      : 'bg-white border-[#E1E8EC] text-[#19324D]',
    hover: isDark ? 'hover:bg-[#263B49]' : 'hover:bg-[#F2F6F7]',
  }

  const filteredQuestions = useMemo(() => {
    return questions.filter((question) => {
      const matchesSearch =
        `${question.title} ${question.description} ${question.topic}`
          .toLowerCase()
          .includes(search.toLowerCase().trim())

      const matchesDifficulty =
        difficulty === 'All' || question.difficulty === difficulty

      const matchesTopic =
        topic === 'All Topics' || question.topic === topic

      const matchesStatus =
        status === 'All' ||
        (status === 'Solved' && question.solved) ||
        (status === 'Attempted' && question.attempted && !question.solved) ||
        (status === 'Not Attempted' && !question.attempted)

      return (
        matchesSearch &&
        matchesDifficulty &&
        matchesTopic &&
        matchesStatus
      )
    })
  }, [questions, search, difficulty, topic, status])

  const solvedCount = questions.filter((q) => q.solved).length
  const attemptedCount = questions.filter((q) => q.attempted).length
  const remainingCount = Math.max(questions.length - solvedCount, 0)
  const totalPoints = questions
    .filter((q) => q.solved)
    .reduce((sum, q) => sum + (Number(q.points) || 0), 0)
  const progressValue = (value) => isLoading ? '…' : loadError ? '—' : value

  const resetFilters = () => {
    setSearch('')
    setDifficulty('All')
    setTopic('All Topics')
    setStatus('All')
  }

  const openQuestion = (question) => {
    onSelectQuestion?.(question)
  }

  const difficultyStyle = (level) => {
    if (level === 'Easy') {
      return 'bg-[#E5F2EF] text-[#28776F]'
    }
    if (level === 'Medium') {
      return 'bg-[#FFF3DE] text-[#A7772D]'
    }
    return 'bg-[#FCE8E8] text-[#C05B5B]'
  }

  return (
    <div className="space-y-6">

      {/* Page heading */}
      <section>
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E5F2EF] text-[#286D68]">
            <ListChecks size={22} />
          </div>
          <div>
            <h1 className={`text-xl font-bold ${theme.text}`}>
              Practice Questions
            </h1>
            <p className={`mt-1 text-xs ${theme.muted}`}>
              Strengthen your SQL skills through hands-on practice.
            </p>
          </div>
        </div>
      </section>

      {/* Statistics */}
      <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
        <div className={`rounded-xl border ${theme.surface} p-5`}>
          <p className={`text-xs ${theme.muted}`}>Total Questions</p>
          <h2 className={`mt-2 text-2xl font-bold ${theme.text}`}>
            {progressValue(questions.length)}
          </h2>
        </div>

        <div className={`rounded-xl border ${theme.surface} p-5`}>
          <p className={`text-xs ${theme.muted}`}>Attempted Questions</p>
          <h2 className={`mt-2 text-2xl font-bold ${theme.text}`}>
            {progressValue(attemptedCount)}
          </h2>
        </div>

        <div className={`rounded-xl border ${theme.surface} p-5`}>
          <p className={`text-xs ${theme.muted}`}>Solved Questions</p>
          <h2 className="mt-2 text-2xl font-bold text-[#2F8D85]">
            {progressValue(solvedCount)}
          </h2>
        </div>

        <div className={`rounded-xl border ${theme.surface} p-5`}>
          <p className={`text-xs ${theme.muted}`}>Remaining to Solve</p>
          <h2 className={`mt-2 text-2xl font-bold ${theme.text}`}>
            {progressValue(remainingCount)}
          </h2>
        </div>

        <div className={`rounded-xl border ${theme.surface} p-5`}>
          <p className={`text-xs ${theme.muted}`}>Points Earned</p>
          <h2 className={`mt-2 text-2xl font-bold ${theme.text}`}>
            {progressValue(totalPoints)}
          </h2>
        </div>
      </section>

      {/* Search and filters */}
      <section className={`rounded-xl border ${theme.surface} p-5`}>
        <div className="mb-4 flex items-center gap-2">
          <Filter size={17} className="text-[#2F8D85]" />
          <h3 className={`text-sm font-semibold ${theme.text}`}>
            Find a Question
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className={`flex items-center gap-2 rounded-lg border px-3 py-3 ${theme.input}`}>
            <Search size={17} className={theme.subtle} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search questions or topics..."
              className="w-full bg-transparent text-xs outline-none"
            />
            {search && (
              <button onClick={() => setSearch('')} aria-label="Clear search">
                <X size={15} />
              </button>
            )}
          </div>

          <select
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className={`rounded-lg border px-3 py-3 text-xs outline-none ${theme.input}`}
          >
            {topics.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className={`mr-1 text-xs font-semibold ${theme.muted}`}>
            Difficulty:
          </span>

          {difficulties.map((item) => (
            <button
              key={item}
              onClick={() => setDifficulty(item)}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                difficulty === item
                  ? 'bg-[#286D68] text-white'
                  : `${theme.surfaceAlt} ${theme.muted}`
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className={`mr-1 text-xs font-semibold ${theme.muted}`}>
            Status:
          </span>

          {['All', 'Solved', 'Attempted', 'Not Attempted'].map((item) => (
            <button
              key={item}
              onClick={() => setStatus(item)}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                status === item
                  ? 'bg-[#245B73] text-white'
                  : `${theme.surfaceAlt} ${theme.muted}`
              }`}
            >
              {item}
            </button>
          ))}

          <button
            onClick={resetFilters}
            className="ml-auto text-xs font-semibold text-[#2F8D85] hover:underline"
          >
            Reset filters
          </button>
        </div>
      </section>

      {/* Question list */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className={`text-sm font-bold ${theme.text}`}>
              Available Questions
            </h2>
            <p className={`mt-1 text-xs ${theme.muted}`}>
              Showing {filteredQuestions.length} of {questions.length} questions
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className={`rounded-xl border ${theme.surface} p-10 text-center`} role="status">
            <p className={`text-sm font-medium ${theme.text}`}>Loading practice questions…</p>
          </div>
        ) : loadError ? (
          <div className={`rounded-xl border ${theme.surface} p-10 text-center`}>
            <p className="text-sm font-semibold text-rose-500" role="alert">{loadError}</p>
            <button
              onClick={() => setReloadKey((key) => key + 1)}
              className="mt-4 text-xs font-semibold text-[#2F8D85] hover:underline"
            >
              Try again
            </button>
          </div>
        ) : filteredQuestions.length > 0 ? (
          <div className="space-y-3">
            {filteredQuestions.map((question) => (
              <article
                key={question.id}
                className={`rounded-xl border ${theme.surface} p-5 transition hover:-translate-y-0.5 hover:shadow-md`}
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 gap-3">
                    <div className={`mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${theme.surfaceAlt}`}>
                      <Code2 size={18} className="text-[#2F8D85]" />
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className={`text-sm font-semibold ${theme.text}`}>
                          {question.title}
                        </h3>

                        {question.solved ? (
                          <CheckCircle2
                            size={15}
                            className="text-[#2F8D85]"
                            aria-label="Solved"
                          />
                        ) : question.attempted ? (
                          <Clock3
                            size={14}
                            className="text-amber-500"
                            aria-label="Attempted"
                          />
                        ) : (
                          <Circle
                            size={14}
                            className={theme.subtle}
                            aria-label="Not Attempted"
                          />
                        )}
                        <span className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                          question.solved
                            ? 'bg-[#E5F2EF] text-[#28776F]'
                            : question.attempted
                              ? 'bg-[#FFF3DE] text-[#A7772D]'
                              : `${theme.surfaceAlt} ${theme.muted}`
                        }`}>
                          {question.solved ? 'Solved' : question.attempted ? 'Attempted' : 'Not Attempted'}
                        </span>
                      </div>

                      <p className={`mt-2 text-xs leading-5 ${theme.muted}`}>
                        {question.description}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        <span className={`rounded-md px-2.5 py-1 text-[10px] font-semibold ${difficultyStyle(question.difficulty)}`}>
                          {question.difficulty}
                        </span>

                        {question.topic && (
                          <span className={`text-[10px] ${theme.muted}`}>
                            {question.topic}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end">
                    {question.points !== null && question.points !== undefined && (
                      <span className={`text-xs font-bold ${theme.text}`}>
                        {question.points} points
                      </span>
                    )}

                    <button
                      onClick={() => openQuestion(question)}
                      className="flex items-center gap-2 rounded-lg bg-[#245B73] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#1B4A60]"
                    >
                      Solve Question
                      <ArrowUpRight size={14} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : questions.length === 0 ? (
          <div className={`rounded-xl border ${theme.surface} p-10 text-center`}>
            <h3 className={`text-sm font-semibold ${theme.text}`}>No practice questions available</h3>
            <p className={`mt-2 text-xs ${theme.muted}`}>
              Published questions will appear here when they are available.
            </p>
          </div>
        ) : (
          <div className={`rounded-xl border ${theme.surface} p-10 text-center`}>
            <Search size={28} className={`mx-auto mb-3 ${theme.subtle}`} />
            <h3 className={`text-sm font-semibold ${theme.text}`}>
              No questions found
            </h3>
            <p className={`mt-2 text-xs ${theme.muted}`}>
              Try changing your search or filters.
            </p>
            <button
              onClick={resetFilters}
              className="mt-4 text-xs font-semibold text-[#2F8D85] hover:underline"
            >
              Clear all filters
            </button>
          </div>
        )}
      </section>

    </div>
  )
}

export default PracticeQuestions
