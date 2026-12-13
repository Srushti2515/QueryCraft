
import { useEffect, useRef, useState } from 'react'
import Editor from '@monaco-editor/react'
import {
  Play,
  RotateCcw,
  Trash2,
  Database,
  Table2,
  ChevronDown,
  ChevronRight,
  Code2,
  Clock3,
  CheckCircle2,
  AlertCircle,
  Copy,
} from 'lucide-react'

const sampleQueries = {
  'All Students': `SELECT *\nFROM students;`,
  'Top Salaries': `SELECT name, salary\nFROM employees\nORDER BY salary DESC\nLIMIT 5;`,
  'Department Count': `SELECT department, COUNT(*) AS total_employees\nFROM employees\nGROUP BY department;`,
  'High Scoring Students': `SELECT name, marks\nFROM students\nWHERE marks > 75\nORDER BY marks DESC;`,
  'Employee Departments': `SELECT e.name, d.department_name\nFROM employees e\nJOIN departments d\nON e.department_id = d.id;`,
}

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '')

export default function SQLPlayground({
  isDark = true,
  question = null,
  questions = [],
  onSelectQuestion,
  onQuestionStatusUpdate,
  questionDetailStatus = 'idle',
  questionDetailError = '',
}) {
  const [query, setQuery] = useState(sampleQueries['All Students'])
  const [selectedSample, setSelectedSample] = useState('All Students')
  const [expandedTables, setExpandedTables] = useState(['database:students'])
  const [schemaData, setSchemaData] = useState(null)
  const [schemaLoading, setSchemaLoading] = useState(true)
  const [schemaError, setSchemaError] = useState('')
  const [schemaReloadKey, setSchemaReloadKey] = useState(0)
  const [results, setResults] = useState([])
  const [columns, setColumns] = useState([])
  const [executionTimeMs, setExecutionTimeMs] = useState(null)
  const [message, setMessage] = useState('Run your query to see results here.')
  const [status, setStatus] = useState('idle')
  const [activeTab, setActiveTab] = useState('results')
  const [submissionStatus, setSubmissionStatus] = useState('idle')
  const [submissionMessage, setSubmissionMessage] = useState('')
  const [submissionResult, setSubmissionResult] = useState(null)
  const [submissionQuestionId, setSubmissionQuestionId] = useState(question?.id)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const submissionLock = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    const loadSchema = async () => {
      setSchemaLoading(true)
      setSchemaError('')
      setSchemaData((current) => current ? { ...current, questionDataset: null } : current)
      try {
        const token = localStorage.getItem('querycraft_token')
        if (!token) throw new Error('Please log in again to inspect database tables.')
        const query = question?.id ? `?questionId=${encodeURIComponent(question.id)}` : ''
        const response = await fetch(`${API_BASE}/sql/schema${query}`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        })
        const data = await response.json()
        if (!response.ok || !data.success || !data.database) {
          throw new Error(data.message || 'Unable to load database schema.')
        }
        if (active) {
          setSchemaData(data)
          const firstQuestionTable = data.questionDataset?.tables?.[0]
          if (firstQuestionTable) {
            setExpandedTables((current) => current.includes(`question:${firstQuestionTable.name}`)
              ? current
              : [...current, `question:${firstQuestionTable.name}`])
          }
        }
      } catch (error) {
        if (active && error.name !== 'AbortError') {
          setSchemaError(error.message || 'Unable to load database schema.')
        }
      } finally {
        if (active) setSchemaLoading(false)
      }
    }
    loadSchema()
    return () => {
      active = false
      controller.abort()
    }
  }, [question?.id, schemaReloadKey])

  const currentQuestionIndex = questions.findIndex(
  (item) => item.id === question?.id
)
const displayedSubmissionStatus = submissionQuestionId === question?.id
  ? submissionStatus
  : 'idle'
const displayedSubmissionResult = submissionQuestionId === question?.id
  ? submissionResult
  : null
const displayedSubmissionMessage = submissionQuestionId === question?.id
  ? submissionMessage
  : ''

const clearSubmissionFeedback = () => {
  setSubmissionQuestionId(question?.id)
  setSubmissionStatus('idle')
  setSubmissionMessage('')
  setSubmissionResult(null)
}

const goToPreviousQuestion = () => {
  if (isSubmitting) return
  if (currentQuestionIndex > 0) {
    onSelectQuestion?.(questions[currentQuestionIndex - 1])
  }
}

const goToNextQuestion = () => {
  if (isSubmitting) return
  if (currentQuestionIndex >= 0 && currentQuestionIndex < questions.length - 1) {
    onSelectQuestion?.(questions[currentQuestionIndex + 1])
  }
}

const submitAnswer = async () => {
  if (submissionLock.current) return
  submissionLock.current = true
  setIsSubmitting(true)
  setSubmissionQuestionId(question?.id)
  setSubmissionResult(null)
  setSubmissionMessage('')

  try {
    if (!question?.id) {
      setSubmissionStatus('error')
      setSubmissionMessage('Select a practice question before submitting an answer.')
      return
    }
    if (!query.trim()) {
      setSubmissionStatus('error')
      setSubmissionMessage('Enter a SQL query before submitting your answer.')
      return
    }

    setSubmissionStatus('loading')
    const token = localStorage.getItem('querycraft_token')
    if (!token) {
      setSubmissionStatus('error')
      setSubmissionMessage('Please log in again before submitting an answer.')
      return
    }

    const response = await fetch(`${API_BASE}/sql/submit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ questionId: question.id, query }),
    })
    const data = await response.json()

    if (!response.ok || !data.success) {
      setSubmissionStatus('error')
      setSubmissionMessage(
        typeof data?.message === 'string'
          ? data.message
          : 'We could not check this answer. Please try again.'
      )
      return
    }

    onQuestionStatusUpdate?.({
      questionId: question.id,
      attempted: data.attempted === true,
      solved: data.solved === true,
    })
    setSubmissionResult(data)
    setSubmissionStatus(data.passed ? 'passed' : 'failed')
  } catch {
    setSubmissionStatus('error')
    setSubmissionMessage(
      'The SQL service could not be reached. Your query is still available in the editor; please try again.'
    )
  } finally {
    submissionLock.current = false
    setIsSubmitting(false)
  }
}

  const panel = isDark
    ? 'bg-[#151b2b] border-[#293247] text-slate-100'
    : 'bg-white border-slate-200 text-slate-800'

  const muted = isDark ? 'text-slate-400' : 'text-slate-500'
  const inputBg = isDark ? 'bg-[#101624]' : 'bg-slate-50'

  const toggleTable = (name) => {
    setExpandedTables((prev) =>
      prev.includes(name)
        ? prev.filter((item) => item !== name)
        : [...prev, name]
    )
  }

  const renderSchemaTable = (table, group) => {
    const tableKey = `${group}:${table.name}`
    const expanded = expandedTables.includes(tableKey)
    return (
      <div key={tableKey}>
        <button
          onClick={() => toggleTable(tableKey)}
          aria-expanded={expanded}
          className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm transition ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}
        >
          {expanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
          <Table2 size={15} className="text-cyan-500" />
          <span className="min-w-0 flex-1 truncate">{table.name}</span>
          <span className={`text-[10px] ${muted}`}>{table.columns.length}</span>
        </button>
        {expanded && (
          <div className={`ml-7 space-y-2 border-l py-2 pl-3 ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
            {table.columns.map((column) => (
              <div key={column.name} className="min-w-0 text-xs">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className={muted}>{column.name}</span>
                  <span className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{column.dataType}</span>
                  {column.isPrimaryKey && <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-semibold text-amber-600">PK</span>}
                  {column.foreignKeys?.map((foreignKey) => (
                    <span key={`${foreignKey.table}.${foreignKey.column}`} className="rounded bg-cyan-500/15 px-1.5 py-0.5 text-[9px] font-semibold text-cyan-600">
                      FK → {foreignKey.table}.{foreignKey.column}
                    </span>
                  ))}
                </div>
                <p className={`mt-0.5 text-[9px] ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>
                  {column.nullable ? 'Nullable' : 'Not null'}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  const loadSample = (name) => {
    clearSubmissionFeedback()
    setSelectedSample(name)
    setQuery(sampleQueries[name])
    setExecutionTimeMs(null)
    setStatus('idle')
    setMessage('Sample query loaded. Click Run Query to run the query.')
    setResults([])
    setColumns([])
  }

const runQuery = async () => {
  setExecutionTimeMs(null)

  if (!query.trim()) {
    setStatus('error')
    setMessage('Please enter a SQL query first.')
    setResults([])
    setColumns([])
    setActiveTab('messages')
    return
  }

  setStatus('idle')
  setMessage('Executing query...')
  setResults([])
  setColumns([])
  setActiveTab('results')

  try {
    const token = localStorage.getItem('querycraft_token')

    if (!token) {
      setStatus('error')
      setMessage('Please log in again before running a query.')
      setActiveTab('messages')
      return
    }

    const response = await fetch(`${API_BASE}/sql/run`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ query, ...(question?.id ? { questionId: question.id } : {}) }),
    })

    const data = await response.json()

    if (!response.ok || !data.success) {
      if (Number.isFinite(data?.executionTimeMs)) {
        setExecutionTimeMs(data.executionTimeMs)
      }
      setStatus('error')
      setMessage(
        typeof data?.message === 'string'
          ? data.message
          : 'We could not run this query. Check the SQL and try again.'
      )
      setResults([])
      setColumns([])
      setActiveTab('messages')
      return
    }

    setColumns(data.data.columns || [])
    setResults(data.data.rows || [])
    setExecutionTimeMs(
      Number.isFinite(data.data.executionTimeMs)
        ? data.data.executionTimeMs
        : null
    )
    setStatus('success')
    setMessage(
      data.data.truncated
        ? `Query executed successfully. The first ${data.data.rowCount} rows are shown (maximum ${data.data.rowLimit}).`
        : `Query executed successfully. ${data.data.rowCount} rows returned.`
    )
  } catch {
    setStatus('error')
    setMessage(
      'The SQL service could not be reached or returned an unexpected response. Please try again.'
    )
    setResults([])
    setColumns([])
    setActiveTab('messages')
  }
}


  const resetQuery = () => {
    clearSubmissionFeedback()
    setQuery(sampleQueries['All Students'])
    setSelectedSample('All Students')
    setExecutionTimeMs(null)
    setResults([])
    setColumns([])
    setStatus('idle')
    setMessage('Editor reset. Run your query to see results here.')
  }

  const clearQuery = () => {
    clearSubmissionFeedback()
    setQuery('')
    setExecutionTimeMs(null)
    setResults([])
    setColumns([])
    setStatus('idle')
    setMessage('Editor cleared.')
  }

  const copyQuery = async () => {
    try {
      await navigator.clipboard.writeText(query)
      setMessage('Query copied to clipboard.')
    } catch {
      setMessage('Unable to copy query in this browser.')
    }
  }

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Code2 size={23} className="text-cyan-500" />
            <h1 className="text-2xl font-bold">SQL Playground</h1>
          </div>
          <p className={`${muted} mt-1 text-sm`}>
            Write, explore, and practice SQL queries in an interactive workspace.
          </p>
        </div>

        <div className="flex items-center gap-2"></div>
      </div>

      
{/* Selected Question */}
{question && (
  <section className={`mb-5 rounded-2xl border p-5 ${panel}`}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <p className={`mb-2 text-xs font-semibold uppercase tracking-wider ${muted}`}>
          Selected Practice Question
        </p>
        <h2 className="text-xl font-bold">{question.title}</h2>
        {questionDetailStatus === 'loading' && (
          <p className={`mt-2 text-xs ${muted}`} role="status">Loading question details…</p>
        )}
        {questionDetailStatus === 'error' && (
          <p className="mt-2 text-xs text-rose-500" role="alert">{questionDetailError}</p>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {question.difficulty && (
          <span className="rounded-lg bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-500">
            {question.difficulty}
          </span>
        )}
        {question.topic && (
          <span className={`rounded-lg border px-3 py-1.5 text-xs ${panel}`}>
            {question.topic}
          </span>
        )}
        {question.points !== null && question.points !== undefined && (
          <span className="rounded-lg bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-500">
            {question.points} Points
          </span>
        )}
      </div>
    </div>

    <div className={`mt-5 border-t pt-4 ${
      isDark ? 'border-slate-700' : 'border-slate-200'
    }`}>
      <h3 className="mb-2 text-sm font-semibold">Problem Description</h3>
      <p className={`text-sm leading-7 ${muted}`}>
        {question.description}
      </p>
    </div>
    {question.requirements && (
      <div className="mt-4">
        <h3 className="mb-2 text-sm font-semibold">Requirements &amp; Constraints</h3>
        <p className={`text-sm leading-7 ${muted}`}>{question.requirements}</p>
      </div>
    )}
    <div className="mt-4 grid gap-4 xl:grid-cols-2">
      <section className={`min-w-0 rounded-xl border p-4 ${panel}`}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">Sample Input</h3>
          {question.datasetReference?.label && <span className={`text-[10px] ${muted}`}>{question.datasetReference.label}</span>}
        </div>
        {question.sampleStatus !== 'available' || !question.sampleInput?.tables?.length ? (
          <p className={`text-xs ${muted}`}>A verified sample input is not available yet.</p>
        ) : (
          <div className="space-y-4">
            {question.sampleInput.tables.map((table) => (
              <div key={table.name} className="min-w-0">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold">Table: {table.name}</span>
                  <span className={`text-[10px] ${muted}`}>{table.rows.length} sample rows</span>
                </div>
                <div className="overflow-x-auto rounded-lg border border-inherit">
                  <table className="min-w-full text-left text-xs">
                    <thead className={inputBg}><tr>{table.columns.map((column) => <th key={column.name} className={`whitespace-nowrap px-3 py-2 font-semibold ${muted}`}>{column.name}<span className="ml-1 font-normal opacity-70">{column.dataType}</span></th>)}</tr></thead>
                    <tbody>{table.rows.map((row, rowIndex) => <tr key={`${table.name}-${rowIndex}`} className={`border-t ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>{table.columns.map((column) => <td key={column.name} className="whitespace-nowrap px-3 py-2">{row[column.name] === null || row[column.name] === undefined ? 'NULL' : String(row[column.name])}</td>)}</tr>)}</tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className={`min-w-0 rounded-xl border p-4 ${panel}`}>
        <h3 className="mb-3 text-sm font-semibold">Expected Output</h3>
        {question.sampleStatus !== 'available' || !question.sampleOutput ? (
          <p className={`text-xs ${muted}`}>A verified expected output is not available yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-inherit">
            <table className="min-w-full text-left text-xs">
              <thead className={inputBg}><tr>{question.sampleOutput.columns.map((column) => <th key={column} className={`whitespace-nowrap px-3 py-2 font-semibold ${muted}`}>{column}</th>)}</tr></thead>
              <tbody>{question.sampleOutput.rows.map((row, rowIndex) => <tr key={rowIndex} className={`border-t ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>{question.sampleOutput.columns.map((column) => <td key={column} className="whitespace-nowrap px-3 py-2">{row[column] === null || row[column] === undefined ? 'NULL' : String(row[column])}</td>)}</tr>)}</tbody>
            </table>
            <div className={`border-t px-3 py-2 text-[10px] ${muted} ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>{question.sampleOutput.rowCount} rows</div>
          </div>
        )}
      </section>
    </div>
    <div className="mt-5 flex items-center justify-between">
  <button
    onClick={goToPreviousQuestion}
    disabled={currentQuestionIndex <= 0 || isSubmitting}
    className={`rounded-lg border px-4 py-2 text-sm font-medium transition ${
      currentQuestionIndex <= 0
        ? 'cursor-not-allowed opacity-40'
        : 'hover:bg-slate-700/10'
    }`}
  >
    ← Previous
  </button>

  <span className={`text-sm ${muted}`}>
    Question {currentQuestionIndex + 1} of {questions.length}
  </span>

  <button
    onClick={goToNextQuestion}
    disabled={
      currentQuestionIndex < 0 ||
      currentQuestionIndex >= questions.length - 1 ||
      isSubmitting
    }
    className={`rounded-lg border px-4 py-2 text-sm font-medium transition ${
      currentQuestionIndex < 0 ||
      currentQuestionIndex >= questions.length - 1
        ? 'cursor-not-allowed opacity-40'
        : 'hover:bg-slate-700/10'
    }`}
  >
    Next →
  </button>
</div>
  </section>
)}

{/* Main workspace */}
{/* Selected Question */}

<div className="grid grid-cols-1 gap-5 xl:grid-cols-[260px_minmax(0,1fr)]">


        {/* Database explorer */}
        <aside className={`rounded-2xl border p-4 ${panel}`}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <Database size={17} className="text-cyan-500" />
              Database Explorer
            </h2>
            <span className={`text-xs ${muted}`}>{schemaData?.database?.tables?.length || 0} tables</span>
          </div>

          <div className={`mb-4 rounded-lg p-3 ${inputBg}`}>
            <p className="text-sm font-medium">{schemaData?.database?.label || 'Practice database'}</p>
            <p className={`mt-1 text-[10px] ${muted}`}>Schema: {schemaData?.database?.schema || 'practice'}</p>
          </div>

          {schemaLoading && !schemaData && <p className={`py-3 text-xs ${muted}`} role="status">Loading database schema…</p>}
          {schemaError && (
            <div className={`mb-3 rounded-lg border border-rose-300/60 p-3 text-xs ${isDark ? 'bg-rose-950/30 text-rose-200' : 'bg-rose-50 text-rose-700'}`} role="alert">
              <p>{schemaError}</p>
              <button onClick={() => setSchemaReloadKey((key) => key + 1)} className="mt-2 font-semibold underline underline-offset-2">Try again</button>
            </div>
          )}

          <div className="space-y-1">
            <p className={`px-2 pb-1 text-[10px] font-bold uppercase tracking-wider ${muted}`}>Available practice tables</p>
            {schemaData?.database?.tables?.length
              ? schemaData.database.tables.map((table) => renderSchemaTable(table, 'database'))
              : !schemaLoading && !schemaError && <p className={`px-2 py-2 text-xs ${muted}`}>No practice tables are available.</p>}
          </div>

          {schemaData?.questionDataset && (
            <section className={`mt-4 border-t pt-4 ${isDark ? 'border-slate-700' : 'border-slate-200'}`} aria-label="Selected question database context">
              <p className={`mb-1 text-[10px] font-bold uppercase tracking-wider ${muted}`}>Selected question dataset</p>
              <p className="mb-2 text-xs font-medium">{schemaData.questionDataset.title}</p>
              <div className="space-y-1">
                {schemaData.questionDataset.tables.length
                  ? schemaData.questionDataset.tables.map((table) => renderSchemaTable(table, 'question'))
                  : <p className={`py-2 text-xs ${muted}`}>No specific table name is listed in this question’s public details.</p>}
              </div>
              <p className={`mt-3 text-[10px] leading-4 ${muted}`}>
                Question data is isolated from the practice database. These temporary tables declare no primary-key or foreign-key constraints.
              </p>
            </section>
          )}

          <section className={`mt-4 border-t pt-4 ${isDark ? 'border-slate-700' : 'border-slate-200'}`} aria-label="Practice database relationships">
            <p className={`mb-2 text-[10px] font-bold uppercase tracking-wider ${muted}`}>Practice database relationships</p>
            {schemaData?.database?.relationships?.length ? (
              <div className="space-y-2">
                {schemaData.database.relationships.map((relationship) => (
                  <p key={`${relationship.fromTable}.${relationship.fromColumn}:${relationship.toTable}.${relationship.toColumn}`} className={`text-[10px] leading-4 ${muted}`}>
                    <span className="font-semibold">{relationship.fromTable}.{relationship.fromColumn}</span>
                    {' references '}
                    <span className="font-semibold">{relationship.toTable}.{relationship.toColumn}</span>
                  </p>
                ))}
              </div>
            ) : (
              <p className={`text-[10px] leading-4 ${muted}`}>No foreign-key constraints are declared in the available practice schema.</p>
            )}
          </section>

          <div className={`mt-6 rounded-xl border p-3 ${
            isDark ? 'border-slate-700 bg-slate-800/40' : 'border-slate-200 bg-slate-50'
          }`}>
            <p className="text-xs font-semibold">Schema keys</p>
            <p className={`mt-2 text-xs leading-5 ${muted}`}>
              PK identifies a row. FK references a primary key in another table. Exploring tables does not change your SQL editor.
            </p>
          </div>
        </aside>

        {/* Editor and results */}
        <div className="min-w-0 space-y-5">

          {/* Editor card */}
          <section className={`overflow-hidden rounded-2xl border ${panel}`}>
            <div className={`flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between ${
              isDark ? 'border-slate-700' : 'border-slate-200'
            }`}>
              <div>
                <h2 className="text-sm font-semibold">Query Editor</h2>
                <p className={`mt-1 text-xs ${muted}`}>SQL · PostgreSQL syntax</p>
              </div>

              <select
                value={selectedSample}
                disabled={isSubmitting}
                onChange={(e) => loadSample(e.target.value)}
                className={`rounded-lg border px-3 py-2 text-xs outline-none ${
                  isDark
                    ? 'border-slate-700 bg-[#101624] text-slate-200'
                    : 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                {Object.keys(sampleQueries).map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </div>

            <div className="overflow-hidden">
              <Editor
                height="330px"
                language="sql"
                theme={isDark ? 'vs-dark' : 'light'}
                value={query}
                onChange={(value) => {
                  setQuery(value || '')
                  setExecutionTimeMs(null)
                  if (!submissionLock.current) {
                    setSubmissionQuestionId(question?.id)
                    setSubmissionStatus('idle')
                    setSubmissionMessage('')
                    setSubmissionResult(null)
                  }
                }}
                options={{
                  readOnly: isSubmitting,
                  minimap: { enabled: false },
                  fontSize: 14,
                  lineNumbers: 'on',
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  wordWrap: 'on',
                  padding: { top: 16 },
                  tabSize: 2,
                }}
              />
            </div>

            <div className={`flex flex-wrap items-center justify-between gap-3 border-t p-4 ${
              isDark ? 'border-slate-700' : 'border-slate-200'
            }`}>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={resetQuery}
                  disabled={isSubmitting}
                  className={`rounded-lg border px-3 py-2 text-xs transition ${
                    isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <RotateCcw size={14} className="mr-1 inline" />
                  Reset
                </button>

                <button
                  onClick={clearQuery}
                  disabled={isSubmitting}
                  className={`rounded-lg border px-3 py-2 text-xs transition ${
                    isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Trash2 size={14} className="mr-1 inline" />
                  Clear
                </button>

                <button
                  onClick={copyQuery}
                  className={`rounded-lg border px-3 py-2 text-xs transition ${
                    isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Copy size={14} className="mr-1 inline" />
                  Copy
                </button>
              </div>

              <button
                onClick={runQuery}
                disabled={isSubmitting}
                className="rounded-lg bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-500"
              >
                <Play size={15} className="mr-2 inline" />
                Run Query
              </button>
              <button
  onClick={submitAnswer}
  disabled={isSubmitting || !question}
  className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
>
  <CheckCircle2 size={15} className={`mr-2 inline ${submissionStatus === 'loading' ? 'animate-pulse' : ''}`} />
  {submissionStatus === 'loading' ? 'Checking Answer…' : 'Submit Answer'}
</button>
            </div>
          </section>


          {/* Results card */}
{displayedSubmissionStatus !== 'idle' && (
  <div
    className={`mb-4 rounded-xl border p-4 text-sm ${
      displayedSubmissionStatus === 'passed'
        ? isDark
          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
          : 'border-emerald-200 bg-emerald-50 text-emerald-700'
        : displayedSubmissionStatus === 'loading'
          ? isDark
            ? 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300'
            : 'border-cyan-200 bg-cyan-50 text-cyan-700'
          : isDark
            ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
            : 'border-rose-200 bg-rose-50 text-rose-700'
    }`}
  >
    <div className="flex items-center gap-2 font-semibold">
      {displayedSubmissionStatus === 'passed'
        ? <CheckCircle2 size={17} />
        : <AlertCircle size={17} />}
      {displayedSubmissionStatus === 'loading'
        ? 'Checking answer'
        : displayedSubmissionStatus === 'passed'
          ? 'Passed'
          : displayedSubmissionStatus === 'failed'
            ? 'Failed'
            : 'Could not check answer'}
    </div>
    {displayedSubmissionResult && (
      <p className="mt-2 font-medium">
        {displayedSubmissionResult.passedTestCases} of {displayedSubmissionResult.totalTestCases} test cases passed.
        {' '}
        {displayedSubmissionResult.pointsAwarded > 0
          ? `${displayedSubmissionResult.pointsAwarded} points awarded.`
          : displayedSubmissionResult.passed && displayedSubmissionResult.alreadySolved
            ? 'Points were already awarded for this question.'
            : 'No points awarded.'}
      </p>
    )}
    <p className="mt-2">
      {displayedSubmissionStatus === 'loading'
        ? 'Running your query against the question test data…'
        : displayedSubmissionResult?.feedback || displayedSubmissionMessage}
    </p>
  </div>
)}
          <section className={`overflow-hidden rounded-2xl border ${panel}`}>
            <div className={`flex flex-wrap items-center justify-between gap-3 border-b p-4 ${
              isDark ? 'border-slate-700' : 'border-slate-200'
            }`}>
              <div className="flex gap-5">
                <button
                  onClick={() => setActiveTab('results')}
                  className={`text-sm font-semibold ${
                    activeTab === 'results' ? 'text-cyan-500' : muted
                  }`}
                >
                  Results
                </button>
                <button
                  onClick={() => setActiveTab('messages')}
                  className={`text-sm font-semibold ${
                    activeTab === 'messages' ? 'text-cyan-500' : muted
                  }`}
                >
                  Messages
                </button>
              </div>
              {executionTimeMs !== null && (
                <div className={`flex items-center gap-1.5 text-xs ${muted}`}>
                  <Clock3 size={14} className="text-cyan-500" />
                  Execution time: {executionTimeMs.toFixed(2)} ms
                </div>
              )}
            </div>

            {activeTab === 'results' ? (
              results.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className={inputBg}>
                      <tr>
                        {columns.map((column) => (
                          <th key={column} className={`whitespace-nowrap px-4 py-3 text-xs font-semibold ${muted}`}>
                            {column}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {results.map((row, index) => (
                        <tr
                          key={index}
                          className={`border-t ${
                            isDark ? 'border-slate-800' : 'border-slate-100'
                          }`}
                        >
                          {columns.map((column) => (
                            <td key={column} className="whitespace-nowrap px-4 py-3 text-xs">
                              {String(row[column] ?? 'NULL')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className={`border-t px-4 py-3 text-xs ${muted} ${
                    isDark ? 'border-slate-700' : 'border-slate-200'
                  }`}>
                    {results.length} rows
                  </div>
                </div>
              ) : (
                <div className="flex min-h-48 flex-col items-center justify-center px-5 text-center">
                  <Database size={30} className={`mb-3 ${muted}`} />
                  <p className="text-sm font-medium">No results to display</p>
                  <p className={`mt-2 text-xs ${muted}`}>
                    Run a sample query to see its output.
                  </p>
                </div>
              )
            ) : (
              <div className="min-h-48 p-5">
                <div className="flex items-center gap-2 text-sm font-medium">
                  {status === 'error' ? (
                    <AlertCircle size={16} className="text-red-500" />
                  ) : (
                    <Clock3 size={16} className="text-cyan-500" />
                  )}
                  Query messages
                </div>
                <p
                  role={status === 'error' ? 'alert' : undefined}
                  className={`mt-3 text-xs leading-6 ${muted}`}
                >
                  {message}
                </p>
              </div>
            )}

            <div className={`border-t px-4 py-3 text-xs ${
              isDark ? 'border-slate-700' : 'border-slate-200'
            } ${status === 'error' ? 'text-red-500' : muted}`}>
              {status === 'error' && <AlertCircle size={13} className="mr-1 inline" />}
              {message}
            </div>
          </section>

        </div>
      </div>
    </div>
  )
}
