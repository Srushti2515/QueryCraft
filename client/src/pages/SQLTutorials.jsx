import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, BookOpen, Clock3, Search } from 'lucide-react'
import SQLLessonContent from '../components/SQLLessonContent'

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '')

export default function SQLTutorials({ theme, navigateTo }) {
  const [allTutorials, setAllTutorials] = useState([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All Topics')
  const [selectedTutorialId, setSelectedTutorialId] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    const loadTutorials = async () => {
      setIsLoading(true)
      setError('')
      try {
        const token = localStorage.getItem('querycraft_token')
        if (!token) throw new Error('Please log in again to view SQL tutorials.')
        const response = await fetch(`${API_BASE}/tutorials`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        const data = await response.json()
        if (!response.ok || !data.success || !Array.isArray(data.tutorials)) {
          throw new Error(data.message || 'Unable to load SQL tutorials.')
        }
        if (active) {
          setAllTutorials(data.tutorials)
          setSelectedTutorialId((current) => current || data.tutorials[0]?.id || null)
        }
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load SQL tutorials.')
      } finally {
        if (active) setIsLoading(false)
      }
    }
    loadTutorials()
    return () => { active = false }
  }, [reloadKey])

  const categories = useMemo(() => [
    'All Topics',
    ...new Set(allTutorials.map((tutorial) => tutorial.category).filter(Boolean)),
  ], [allTutorials])

  const tutorials = useMemo(() => {
    const query = search.toLowerCase().trim()
    return allTutorials.filter((tutorial) => {
      const searchable = [tutorial.title, tutorial.description, tutorial.explanation, tutorial.category]
        .filter(Boolean).join(' ').toLowerCase()
      return (!query || searchable.includes(query)) &&
        (category === 'All Topics' || tutorial.category === category)
    })
  }, [allTutorials, search, category])

  useEffect(() => {
    if (!tutorials.some((tutorial) => String(tutorial.id) === String(selectedTutorialId))) {
      setSelectedTutorialId(tutorials[0]?.id || null)
    }
  }, [tutorials, selectedTutorialId])

  const selectedIndex = tutorials.findIndex(
    (tutorial) => String(tutorial.id) === String(selectedTutorialId)
  )
  const selectedTutorial = selectedIndex >= 0 ? tutorials[selectedIndex] : null

  return (
    <div className="space-y-7">
      <section>
        <div className="flex items-center gap-2 text-[#2F8D85]">
          <BookOpen size={19} />
          <span className="text-xs font-semibold">FOCUSED SQL LEARNING</span>
        </div>
        <h1 className={`mt-2 text-2xl font-bold ${theme.text}`}>SQL Tutorials</h1>
        <p className={`mt-2 max-w-2xl text-sm leading-6 ${theme.muted}`}>
          Explore individual SQL concepts with explanations, sample tables, worked queries and practice exercises.
        </p>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className={`rounded-xl border ${theme.surface} p-5`}>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#2F8D85]">Courses</p>
          <h2 className={`mt-2 text-sm font-bold ${theme.text}`}>Structured learning paths</h2>
          <p className={`mt-2 text-xs leading-5 ${theme.muted}`}>
            Courses group related lessons into a guided sequence from SQL basics to intermediate topics.
          </p>
          <button onClick={() => navigateTo('SQL Courses')} className="mt-4 flex items-center gap-2 text-xs font-semibold text-[#2F8D85]">
            Browse courses <ArrowRight size={14} />
          </button>
        </div>
        <div className={`rounded-xl border ${theme.surface} p-5`}>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#2F8D85]">Tutorials</p>
          <h2 className={`mt-2 text-sm font-bold ${theme.text}`}>Focused concept explanations</h2>
          <p className={`mt-2 text-xs leading-5 ${theme.muted}`}>
            Tutorials explain one concept at a time for quick reference or review.
          </p>
        </div>
      </section>

      <section className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className={`flex items-center gap-2 rounded-lg border ${theme.border} ${theme.surface} px-3 py-3 lg:w-80`}>
          <Search size={17} className={theme.muted} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search tutorials..."
            className={`w-full bg-transparent text-xs outline-none ${theme.text}`}
            aria-label="Search tutorials"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {categories.map((item) => (
            <button
              key={item}
              onClick={() => setCategory(item)}
              className={`rounded-lg border px-3 py-2 text-[11px] font-medium ${category === item ? 'border-[#286D68] bg-[#286D68] text-white' : `${theme.border} ${theme.muted} ${theme.surface}`}`}
            >
              {item}
            </button>
          ))}
        </div>
      </section>

      {isLoading ? (
        <section className={`rounded-xl border ${theme.surface} p-10 text-center`} role="status">
          <p className={`text-sm ${theme.muted}`}>Loading tutorials…</p>
        </section>
      ) : error ? (
        <section className={`rounded-xl border ${theme.surface} p-10 text-center`}>
          <p className="text-sm text-rose-500" role="alert">{error}</p>
          <button onClick={() => setReloadKey((key) => key + 1)} className="mt-4 text-xs font-semibold text-[#2F8D85]">Try again</button>
        </section>
      ) : tutorials.length === 0 ? (
        <section className={`rounded-xl border ${theme.surface} p-10 text-center`}>
          <Search className={`mx-auto mb-3 ${theme.subtle}`} size={25} />
          <p className={`text-sm font-semibold ${theme.text}`}>{allTutorials.length ? 'No tutorials found' : 'No tutorials available yet'}</p>
          <p className={`mt-2 text-xs ${theme.muted}`}>{allTutorials.length ? 'Try another search or topic.' : 'Tutorial content will appear here when it is published.'}</p>
        </section>
      ) : (
        <section className="grid gap-5 lg:grid-cols-[290px_minmax(0,1fr)]">
          <aside className={`rounded-xl border ${theme.surface} p-4`} aria-label="Tutorial topics">
            <p className={`mb-3 text-[10px] font-bold uppercase tracking-wider ${theme.subtle}`}>{tutorials.length} tutorials</p>
            <div className="space-y-2">
              {tutorials.map((tutorial) => (
                <button
                  key={tutorial.id}
                  onClick={() => setSelectedTutorialId(tutorial.id)}
                  aria-current={String(selectedTutorialId) === String(tutorial.id) ? 'page' : undefined}
                  className={`w-full rounded-lg p-3 text-left transition ${String(selectedTutorialId) === String(tutorial.id) ? 'bg-[#286D68] text-white' : `${theme.hover} ${theme.text}`}`}
                >
                  <span className="block text-xs font-semibold">{tutorial.title}</span>
                  <span className="mt-1 block text-[10px] opacity-75">{tutorial.category} · {tutorial.difficulty}</span>
                </button>
              ))}
            </div>
          </aside>

          {selectedTutorial && (
            <article className={`min-w-0 rounded-xl border ${theme.surface} p-5 sm:p-7`}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-[#E5F2EF] px-2 py-1 text-[10px] font-semibold text-[#286D68]">{selectedTutorial.difficulty}</span>
                {selectedTutorial.duration && <span className={`flex items-center gap-1 text-[10px] ${theme.muted}`}><Clock3 size={12} />{selectedTutorial.duration}</span>}
                {selectedTutorial.courseTitle && <span className={`text-[10px] ${theme.muted}`}>{selectedTutorial.courseTitle}</span>}
              </div>
              <h2 className={`mt-4 text-2xl font-bold ${theme.text}`}>{selectedTutorial.title}</h2>
              {selectedTutorial.description && <p className={`mt-2 text-sm font-medium ${theme.muted}`}>{selectedTutorial.description}</p>}
              <div className="mt-6">
                <SQLLessonContent lesson={selectedTutorial} sampleTables={selectedTutorial.sampleTables || []} theme={theme} />
              </div>
              <div className={`mt-7 flex items-center justify-between gap-3 border-t ${theme.border} pt-5`}>
                <button
                  onClick={() => setSelectedTutorialId(tutorials[selectedIndex - 1]?.id)}
                  disabled={selectedIndex <= 0}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40 ${theme.border} ${theme.text}`}
                >
                  <ArrowRight size={14} className="rotate-180" /> Previous
                </button>
                <span className={`text-[10px] ${theme.muted}`}>{selectedIndex + 1} of {tutorials.length}</span>
                <button
                  onClick={() => setSelectedTutorialId(tutorials[selectedIndex + 1]?.id)}
                  disabled={selectedIndex >= tutorials.length - 1}
                  className="flex items-center gap-2 rounded-lg bg-[#286D68] px-3 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next <ArrowRight size={14} />
                </button>
              </div>
            </article>
          )}
        </section>
      )}
    </div>
  )
}
