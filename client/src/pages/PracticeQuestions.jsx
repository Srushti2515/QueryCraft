
import { useMemo, useState } from 'react'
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

export const questions = [
 
  // SELECT & DISTINCT — 8 questions
  { id: 1, title: 'Retrieve All Student Records', description: 'Display all columns from the Students table.', topic: 'SELECT', difficulty: 'Easy', points: 10, solved: true },
  { id: 2, title: 'Select Specific Columns', description: 'Display only student names and email addresses.', topic: 'SELECT', difficulty: 'Easy', points: 10, solved: false },
  { id: 3, title: 'Find Unique Departments', description: 'Display all unique department names.', topic: 'DISTINCT', difficulty: 'Easy', points: 10, solved: false },
  { id: 4, title: 'Retrieve Employee Details', description: 'Display employee ID, name, and salary.', topic: 'SELECT', difficulty: 'Easy', points: 10, solved: false },
  { id: 5, title: 'Find Unique Job Roles', description: 'List distinct job roles from the Employees table.', topic: 'DISTINCT', difficulty: 'Easy', points: 10, solved: false },
  { id: 6, title: 'Select Product Information', description: 'Retrieve product names and their prices.', topic: 'SELECT', difficulty: 'Medium', points: 20, solved: false },
  { id: 7, title: 'Find Unique City Names', description: 'Display unique customer cities without duplicates.', topic: 'DISTINCT', difficulty: 'Medium', points: 20, solved: false },
  { id: 8, title: 'Retrieve Selected Order Details', description: 'Display order IDs, customer IDs, and order dates.', topic: 'SELECT', difficulty: 'Hard', points: 30, solved: false },

  // WHERE & Operators — 8 questions
  { id: 9, title: 'Filter Students by Marks', description: 'Find students who scored more than 75 marks.', topic: 'WHERE', difficulty: 'Easy', points: 10, solved: false },
  { id: 10, title: 'Find Employees by Department', description: 'Retrieve employees working in the IT department.', topic: 'WHERE', difficulty: 'Easy', points: 10, solved: false },
  { id: 11, title: 'Find Affordable Products', description: 'Display products priced below 500.', topic: 'WHERE', difficulty: 'Easy', points: 10, solved: false },
  { id: 12, title: 'Filter Orders by Status', description: 'Find all orders with a Delivered status.', topic: 'WHERE', difficulty: 'Easy', points: 10, solved: false },
  { id: 13, title: 'Find Employees in a Salary Range', description: 'Retrieve employees earning between 30000 and 60000.', topic: 'WHERE', difficulty: 'Medium', points: 20, solved: false },
  { id: 14, title: 'Find Students from Selected Cities', description: 'Find students living in Mumbai or Pune.', topic: 'WHERE', difficulty: 'Medium', points: 20, solved: false },
  { id: 15, title: 'Find Customers with Missing Emails', description: 'Retrieve customers whose email address is NULL.', topic: 'WHERE', difficulty: 'Medium', points: 20, solved: false },
  { id: 16, title: 'Find Products Outside a Price Range', description: 'Find products priced below 100 or above 1000.', topic: 'WHERE', difficulty: 'Hard', points: 30, solved: false },

  // ORDER BY & LIMIT — 6 questions
  { id: 17, title: 'Sort Employees by Salary', description: 'Display employees from highest to lowest salary.', topic: 'ORDER BY', difficulty: 'Easy', points: 10, solved: false },
  { id: 18, title: 'Sort Students Alphabetically', description: 'Display student names in alphabetical order.', topic: 'ORDER BY', difficulty: 'Easy', points: 10, solved: false },
  { id: 19, title: 'Find the Five Most Expensive Products', description: 'Retrieve the five products with the highest prices.', topic: 'LIMIT', difficulty: 'Easy', points: 15, solved: false },
  { id: 20, title: 'Sort Orders by Date', description: 'Display the newest orders first.', topic: 'ORDER BY', difficulty: 'Medium', points: 20, solved: false },
  { id: 21, title: 'Find the Three Lowest Salaries', description: 'Retrieve the three employees with the lowest salaries.', topic: 'LIMIT', difficulty: 'Medium', points: 20, solved: false },
  { id: 22, title: 'Sort by Multiple Columns', description: 'Sort employees by department and then by salary.', topic: 'ORDER BY', difficulty: 'Hard', points: 30, solved: false },

  // Aggregate Functions — 8 questions
  { id: 23, title: 'Count Total Students', description: 'Find the total number of student records.', topic: 'COUNT', difficulty: 'Easy', points: 10, solved: false },
  { id: 24, title: 'Calculate Average Salary', description: 'Find the average salary of all employees.', topic: 'AVG', difficulty: 'Easy', points: 10, solved: false },
  { id: 25, title: 'Find Maximum Product Price', description: 'Find the highest product price.', topic: 'MAX', difficulty: 'Easy', points: 10, solved: false },
  { id: 26, title: 'Calculate Total Sales', description: 'Calculate the sum of all sales amounts.', topic: 'SUM', difficulty: 'Medium', points: 20, solved: false },
  { id: 27, title: 'Find Minimum Employee Salary', description: 'Find the lowest salary in the Employees table.', topic: 'MIN', difficulty: 'Medium', points: 20, solved: false },
  { id: 28, title: 'Count Completed Orders', description: 'Count the number of orders with Completed status.', topic: 'COUNT', difficulty: 'Medium', points: 20, solved: false },
  { id: 29, title: 'Calculate Average Product Price', description: 'Find the average price of products in the database.', topic: 'AVG', difficulty: 'Medium', points: 20, solved: false },
  { id: 30, title: 'Calculate Total and Average Sales', description: 'Find both the total and average sales amount.', topic: 'SUM', difficulty: 'Hard', points: 30, solved: false },

  // GROUP BY & HAVING — 7 questions
  { id: 31, title: 'Count Students by Department', description: 'Find the number of students in each department.', topic: 'GROUP BY', difficulty: 'Easy', points: 15, solved: false },
  { id: 32, title: 'Calculate Department-wise Salary', description: 'Find the average salary for each department.', topic: 'GROUP BY', difficulty: 'Easy', points: 15, solved: false },
  { id: 33, title: 'Count Employees by Job Role', description: 'Count employees working in each job role.', topic: 'GROUP BY', difficulty: 'Medium', points: 20, solved: false },
  { id: 34, title: 'Find Departments with More Than Five Employees', description: 'Display departments having more than five employees.', topic: 'HAVING', difficulty: 'Medium', points: 25, solved: false },
  { id: 35, title: 'Find Customers with Multiple Orders', description: 'Find customers who have placed more than two orders.', topic: 'HAVING', difficulty: 'Medium', points: 25, solved: false },
  { id: 36, title: 'Calculate Monthly Sales', description: 'Group orders by month and calculate total sales.', topic: 'GROUP BY', difficulty: 'Hard', points: 30, solved: false },
  { id: 37, title: 'Find High Revenue Categories', description: 'Find product categories whose total revenue exceeds 50000.', topic: 'HAVING', difficulty: 'Hard', points: 30, solved: false },

  // JOINS — 8 questions
  { id: 38, title: 'Find Employees with Department Names', description: 'Display employee names along with their department names.', topic: 'JOIN', difficulty: 'Easy', points: 15, solved: true },
  { id: 39, title: 'Display Orders with Customer Names', description: 'Join Orders and Customers to display customer names with orders.', topic: 'JOIN', difficulty: 'Easy', points: 15, solved: false },
  { id: 40, title: 'Find Students with Course Names', description: 'Display student names along with their enrolled courses.', topic: 'JOIN', difficulty: 'Medium', points: 25, solved: false },
  { id: 41, title: 'Find Customers Without Orders', description: 'Find customers who have not placed any orders.', topic: 'JOIN', difficulty: 'Medium', points: 25, solved: false },
  { id: 42, title: 'Display Products and Categories', description: 'Show product names along with their category names.', topic: 'JOIN', difficulty: 'Medium', points: 25, solved: false },
  { id: 43, title: 'Find Employees and Their Managers', description: 'Use a self join to display employee names and manager names.', topic: 'JOIN', difficulty: 'Hard', points: 35, solved: false },
  { id: 44, title: 'Find Products Never Ordered', description: 'Find products that do not appear in any order items.', topic: 'JOIN', difficulty: 'Hard', points: 35, solved: false },
  { id: 45, title: 'Combine Customer and Payment Details', description: 'Display customer information with their payment records.', topic: 'JOIN', difficulty: 'Hard', points: 35, solved: false },

  // Subqueries — 5 questions
  { id: 46, title: 'Find the Second Highest Salary', description: 'Retrieve the second highest distinct employee salary.', topic: 'Subqueries', difficulty: 'Easy', points: 20, solved: false },
  { id: 47, title: 'Find Employees Above Average Salary', description: 'Find employees earning more than the company average.', topic: 'Subqueries', difficulty: 'Medium', points: 25, solved: false },
  { id: 48, title: 'Find the Highest Paid Employee in Each Department', description: 'Use a correlated subquery to find the highest-paid employee in each department.', topic: 'Subqueries', difficulty: 'Medium', points: 30, solved: false },
  { id: 49, title: 'Find Products Costlier Than Average', description: 'Find products whose price is above the average product price.', topic: 'Subqueries', difficulty: 'Hard', points: 35, solved: false },
  { id: 50, title: 'Find Customers with Above-Average Orders', description: 'Find customers whose order count is above the average customer order count.', topic: 'Subqueries', difficulty: 'Hard', points: 40, solved: false },
]


const difficulties = ['All', 'Easy', 'Medium', 'Hard']

const topics = [
  'All Topics',
  'SELECT',
  'WHERE',
  'ORDER BY',
  'GROUP BY',
  'JOIN',
  'Subqueries',
]

function PracticeQuestions({
  isDark,
  navigateTo,
  onSelectQuestion,
}) {
  const [search, setSearch] = useState('')
  const [difficulty, setDifficulty] = useState('All')
  const [topic, setTopic] = useState('All Topics')
  const [status, setStatus] = useState('All')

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
        (status === 'Unsolved' && !question.solved)

      return (
        matchesSearch &&
        matchesDifficulty &&
        matchesTopic &&
        matchesStatus
      )
    })
  }, [search, difficulty, topic, status])

  const solvedCount = questions.filter((q) => q.solved).length
  const totalPoints = questions
    .filter((q) => q.solved)
    .reduce((sum, q) => sum + q.points, 0)

  const resetFilters = () => {
    setSearch('')
    setDifficulty('All')
    setTopic('All Topics')
    setStatus('All')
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
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className={`rounded-xl border ${theme.surface} p-5`}>
          <p className={`text-xs ${theme.muted}`}>Total Questions</p>
          <h2 className={`mt-2 text-2xl font-bold ${theme.text}`}>
            {questions.length}
          </h2>
        </div>

        <div className={`rounded-xl border ${theme.surface} p-5`}>
          <p className={`text-xs ${theme.muted}`}>Solved Questions</p>
          <h2 className="mt-2 text-2xl font-bold text-[#2F8D85]">
            {solvedCount}
          </h2>
        </div>

        <div className={`rounded-xl border ${theme.surface} p-5`}>
          <p className={`text-xs ${theme.muted}`}>Points Earned</p>
          <h2 className={`mt-2 text-2xl font-bold ${theme.text}`}>
            {totalPoints}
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

          {['All', 'Solved', 'Unsolved'].map((item) => (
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

        {filteredQuestions.length > 0 ? (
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
                        ) : (
                          <Circle
                            size={14}
                            className={theme.subtle}
                            aria-label="Unsolved"
                          />
                        )}
                      </div>

                      <p className={`mt-2 text-xs leading-5 ${theme.muted}`}>
                        {question.description}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        <span className={`rounded-md px-2.5 py-1 text-[10px] font-semibold ${difficultyStyle(question.difficulty)}`}>
                          {question.difficulty}
                        </span>

                        <span className={`text-[10px] ${theme.muted}`}>
                          {question.topic}
                        </span>

                        <span className={`flex items-center gap-1 text-[10px] ${theme.muted}`}>
                          <Clock3 size={12} />
                          {question.time}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end">
                    <span className={`text-xs font-bold ${theme.text}`}>
                      {question.points} points
                    </span>

                    <button
                      onClick={() => onSelectQuestion(question)}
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

      <p className={`text-center text-[10px] ${theme.subtle}`}>
        Sample questions and progress are currently used for frontend development.
      </p>
    </div>
  )
}

export default PracticeQuestions
