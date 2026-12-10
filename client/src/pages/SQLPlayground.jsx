
import { useState } from 'react'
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

const initialResults = [
  { id: 1, name: 'Aarav Sharma', email: 'aarav@example.com', department: 'Computer Science', marks: 88 },
  { id: 2, name: 'Priya Patil', email: 'priya@example.com', department: 'Information Technology', marks: 92 },
  { id: 3, name: 'Rahul Verma', email: 'rahul@example.com', department: 'Computer Science', marks: 79 },
  { id: 4, name: 'Sneha Kulkarni', email: 'sneha@example.com', department: 'Electronics', marks: 85 },
]

const tables = [
  {
    name: 'students',
    columns: ['id (INTEGER)', 'name (VARCHAR)', 'email (VARCHAR)', 'department (VARCHAR)', 'marks (INTEGER)'],
  },
  {
    name: 'employees',
    columns: ['id (INTEGER)', 'name (VARCHAR)', 'salary (NUMERIC)', 'department_id (INTEGER)'],
  },
  {
    name: 'departments',
    columns: ['id (INTEGER)', 'department_name (VARCHAR)'],
  },
  {
    name: 'orders',
    columns: ['id (INTEGER)', 'customer_id (INTEGER)', 'order_date (DATE)', 'total_amount (NUMERIC)'],
  },
]

export default function SQLPlayground({ isDark = true, question = null, questions = [], onSelectQuestion, }) {
  const [query, setQuery] = useState(sampleQueries['All Students'])
  const [selectedSample, setSelectedSample] = useState('All Students')
  const [expandedTables, setExpandedTables] = useState(['students'])
  const [results, setResults] = useState([])
  const [columns, setColumns] = useState([])
  const [message, setMessage] = useState('Run your query to see results here.')
  const [status, setStatus] = useState('idle')
  const [activeTab, setActiveTab] = useState('results')
  const [submissionStatus, setSubmissionStatus] = useState('idle')
  const [submissionMessage, setSubmissionMessage] = useState('')

  const currentQuestionIndex = questions.findIndex(
  (item) => item.id === question?.id
)

const goToPreviousQuestion = () => {
  if (currentQuestionIndex > 0) {
    onSelectQuestion?.(questions[currentQuestionIndex - 1])
  }
}

const goToNextQuestion = () => {
  if (currentQuestionIndex >= 0 && currentQuestionIndex < questions.length - 1) {
    onSelectQuestion?.(questions[currentQuestionIndex + 1])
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

  const loadSample = (name) => {
    setSelectedSample(name)
    setQuery(sampleQueries[name])
    setStatus('idle')
    setMessage('Sample query loaded. Click Run Query to preview the output.')
    setResults([])
    setColumns([])
  }

  // Frontend demonstration only. Real SQL execution will be connected later.
  const runQuery = () => {
    if (!query.trim()) {
      setStatus('error')
      setMessage('Please enter a SQL query first.')
      setResults([])
      return
    }

    const normalized = query.toLowerCase().replace(/\s+/g, ' ').trim()

    if (!normalized.startsWith('select')) {
      setStatus('error')
      setMessage('For this demo, only SELECT queries are supported.')
      setResults([])
      return
    }

    setStatus('success')
    setActiveTab('results')

    if (normalized.includes('employees') && normalized.includes('departments')) {
      setColumns(['name', 'department_name'])
      setResults([
        { name: 'Aarav Sharma', department_name: 'Computer Science' },
        { name: 'Priya Patil', department_name: 'Information Technology' },
        { name: 'Rahul Verma', department_name: 'Electronics' },
      ])
    } else if (normalized.includes('group by') && normalized.includes('department')) {
      setColumns(['department', 'total_employees'])
      setResults([
        { department: 'Computer Science', total_employees: 12 },
        { department: 'Information Technology', total_employees: 8 },
        { department: 'Electronics', total_employees: 6 },
      ])
    } else if (normalized.includes('employees')) {
      setColumns(['name', 'salary'])
      setResults([
        { name: 'Aarav Sharma', salary: 75000 },
        { name: 'Priya Patil', salary: 68000 },
        { name: 'Rahul Verma', salary: 55000 },
      ])
    } else if (normalized.includes('marks')) {
      setColumns(['name', 'marks'])
      setResults([
        { name: 'Priya Patil', marks: 92 },
        { name: 'Aarav Sharma', marks: 88 },
        { name: 'Sneha Kulkarni', marks: 85 },
      ])
    } else {
      setColumns(['id', 'name', 'email', 'department', 'marks'])
      setResults(initialResults)
    }

    setMessage(`Demo preview: ${results.length || 0} rows available. This is simulated output, not a database result.`)
    setMessage('Demo output generated successfully. This is simulated data, not a live database result.')
  }

  const resetQuery = () => {
    setQuery(sampleQueries['All Students'])
    setSelectedSample('All Students')
    setResults([])
    setColumns([])
    setStatus('idle')
    setMessage('Editor reset. Run your query to see results here.')
  }

  const clearQuery = () => {
    setQuery('')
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

        <div className="flex items-center gap-2">
          <span className={`rounded-lg border px-3 py-2 text-xs ${panel}`}>
            <Database size={14} className="mr-2 inline text-cyan-500" />
            Demo Database
          </span>
          <span className="rounded-lg bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-500">
            Preview Mode
          </span>
        </div>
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
      </div>

      <div className="flex flex-wrap gap-2">
        <span className="rounded-lg bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-500">
          {question.difficulty}
        </span>
        <span className={`rounded-lg border px-3 py-1.5 text-xs ${panel}`}>
          {question.topic}
        </span>
        <span className="rounded-lg bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-500">
          {question.points} Points
        </span>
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
    <div className="mt-5 flex items-center justify-between">
  <button
    onClick={goToPreviousQuestion}
    disabled={currentQuestionIndex <= 0}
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
      currentQuestionIndex >= questions.length - 1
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
            <span className={`text-xs ${muted}`}>4 tables</span>
          </div>

          <div className={`mb-4 rounded-lg p-3 ${inputBg}`}>
            <p className="text-sm font-medium">querycraft_db</p>
            <p className={`mt-1 text-xs ${muted}`}>Connected to demo schema</p>
          </div>

          <div className="space-y-2">
            {tables.map((table) => {
              const expanded = expandedTables.includes(table.name)

              return (
                <div key={table.name}>
                  <button
                    onClick={() => toggleTable(table.name)}
                    className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm transition ${
                      isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                    }`}
                  >
                    {expanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                    <Table2 size={15} className="text-cyan-500" />
                    <span>{table.name}</span>
                  </button>

                  {expanded && (
                    <div className={`ml-7 space-y-2 border-l pl-3 py-2 ${
                      isDark ? 'border-slate-700' : 'border-slate-200'
                    }`}>
                      {table.columns.map((column) => (
                        <p key={column} className={`text-xs ${muted}`}>
                          {column}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          <div className={`mt-6 rounded-xl border p-3 ${
            isDark ? 'border-slate-700 bg-slate-800/40' : 'border-slate-200 bg-slate-50'
          }`}>
            <p className="text-xs font-semibold">Quick tip</p>
            <p className={`mt-2 text-xs leading-5 ${muted}`}>
              Select a sample query, explore the tables, and practice writing SQL statements.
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
                onChange={(value) => setQuery(value || '')}
                options={{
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
                  className={`rounded-lg border px-3 py-2 text-xs transition ${
                    isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <RotateCcw size={14} className="mr-1 inline" />
                  Reset
                </button>

                <button
                  onClick={clearQuery}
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
                className="rounded-lg bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-500"
              >
                <Play size={15} className="mr-2 inline" />
                Run Query
              </button>
              <button
  onClick={() => {
    setSubmissionStatus('idle')
    setSubmissionMessage(
      'Answer evaluation will be available after backend integration.'
    )
  }}
  className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500"
>
  <CheckCircle2 size={15} className="mr-2 inline" />
  Submit Answer
</button>
            </div>
          </section>


          {/* Results card */}
          {submissionMessage && (
  <div
    className={`mb-4 rounded-xl border p-4 text-sm ${
      isDark
        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
        : 'border-emerald-200 bg-emerald-50 text-emerald-700'
    }`}
  >
    <div className="flex items-center gap-2 font-semibold">
      <CheckCircle2 size={17} />
      Submission Feedback
    </div>
    <p className="mt-2">{submissionMessage}</p>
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

              {status === 'success' && activeTab === 'results' && (
                <span className="text-xs text-emerald-500">
                  <CheckCircle2 size={14} className="mr-1 inline" />
                  Preview generated
                </span>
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
                    {results.length} preview rows
                  </div>
                </div>
              ) : (
                <div className="flex min-h-48 flex-col items-center justify-center px-5 text-center">
                  <Database size={30} className={`mb-3 ${muted}`} />
                  <p className="text-sm font-medium">No results to display</p>
                  <p className={`mt-2 text-xs ${muted}`}>
                    Run a sample query to see its simulated output.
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
                <p className={`mt-3 text-xs leading-6 ${muted}`}>{message}</p>
              </div>
            )}

            <div className={`border-t px-4 py-3 text-xs ${
              isDark ? 'border-slate-700' : 'border-slate-200'
            } ${status === 'error' ? 'text-red-500' : muted}`}>
              {status === 'error' && <AlertCircle size={13} className="mr-1 inline" />}
              {message}
            </div>
          </section>

          <p className={`text-xs leading-5 ${muted}`}>
            Note: This is a frontend demonstration. Query results are simulated and are not produced by PostgreSQL.
          </p>
        </div>
      </div>
    </div>
  )
}
