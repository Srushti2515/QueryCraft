import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Database,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  Sparkles,
  Code2,
} from 'lucide-react'

function Signup() {
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

const navigate = useNavigate()
const [loading, setLoading] = useState(false)
const [error, setError] = useState('')

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  })

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  const handleSubmit = async (e) => {
  e.preventDefault()
  setError('')

  if (formData.password !== formData.confirmPassword) {
    setError('Passwords do not match!')
    return
  }

  try {
    setLoading(true)

    const response = await fetch(
      `${import.meta.env.VITE_API_URL}/auth/register`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fullName: formData.fullName,
          email: formData.email,
          password: formData.password,
        }),
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Registration failed.')
    }

    alert('Account created successfully! Please log in.')
    navigate('/login')
  } catch (error) {
    setError(error.message || 'Unable to connect to the server.')
  } finally {
    setLoading(false)
  }
}

  const inputStyle =
    'w-full bg-transparent py-3.5 text-sm text-slate-800 outline-none placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-500'

  const fieldStyle =
    'flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 transition focus-within:border-teal-600 focus-within:ring-2 focus-within:ring-teal-600/10 dark:border-slate-700 dark:bg-[#101e29] dark:focus-within:border-teal-400 dark:focus-within:ring-teal-400/10'

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f3f6f7] px-4 py-10 text-[#18354c] dark:bg-[#0d1923] dark:text-slate-100">

      {/* Background decoration */}
      <div className="pointer-events-none absolute -left-40 top-0 h-96 w-96 rounded-full bg-teal-500/10 blur-[130px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-20 h-96 w-96 rounded-full bg-sky-600/10 blur-[130px]" />

      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5 dark:border-slate-700 dark:bg-[#172a36] dark:shadow-black/30 md:grid-cols-2">

        {/* Branding section */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-[#eaf3f3] p-10 dark:bg-[#142432] md:flex">

          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#246078] text-white shadow-lg shadow-sky-900/15">
                <Database size={25} />
              </div>

              <div>
                <h1 className="text-xl font-bold tracking-tight text-[#18354c] dark:text-white">
                  QueryCraft
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  SQL Learning Platform
                </p>
              </div>
            </div>

            <div className="mt-24">
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#d8eeea] text-[#247b75] dark:border dark:border-teal-400/20 dark:bg-teal-400/10 dark:text-teal-300">
                <Code2 size={29} />
              </div>

              <h2 className="text-4xl font-bold leading-tight tracking-tight text-[#18354c] dark:text-white">
                Master SQL.
                <br />
                One Query at a Time.
              </h2>

              <p className="mt-5 max-w-sm text-sm leading-7 text-slate-600 dark:text-slate-400">
                Learn SQL, practice real-world problems and improve your database skills with your personal AI learning companion.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#dce9e8] bg-white/80 p-5 dark:border-slate-700 dark:bg-white/[0.04]">
            <Sparkles className="mb-3 text-[#229b94] dark:text-teal-300" size={22} />
            <p className="text-sm font-semibold text-[#18354c] dark:text-slate-200">
              Your journey to becoming confident in SQL starts here.
            </p>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Learn · Practice · Improve
            </p>
          </div>

          <div className="pointer-events-none absolute -bottom-20 -right-20 h-64 w-64 rounded-full border border-teal-600/10 dark:border-teal-300/10" />
        </div>

        {/* Signup form */}
        <div className="flex flex-col justify-center p-6 sm:p-10 md:p-12">

          {/* Mobile branding */}
          <div className="mb-9 flex items-center gap-3 md:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#246078] text-white">
              <Database size={23} />
            </div>
            <div>
              <h1 className="font-bold text-[#18354c] dark:text-white">
                QueryCraft
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                SQL Learning Platform
              </p>
            </div>
          </div>

          <div className="mb-8">
            <p className="mb-2 text-xs font-semibold tracking-[0.15em] text-[#218f89] dark:text-teal-400">
              GET STARTED FOR FREE
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-[#18354c] dark:text-white">
              Create your account
            </h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Start your SQL learning journey today.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Full Name
              </label>
              <div className={fieldStyle}>
                <User size={18} className="shrink-0 text-slate-400 dark:text-slate-500" />
                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  required
                  autoComplete="name"
                  className={inputStyle}
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Email Address
              </label>
              <div className={fieldStyle}>
                <Mail size={18} className="shrink-0 text-slate-400 dark:text-slate-500" />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  required
                  autoComplete="email"
                  className={inputStyle}
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Password
              </label>
              <div className={fieldStyle}>
                <Lock size={18} className="shrink-0 text-slate-400 dark:text-slate-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Create a password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  className={inputStyle}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-slate-400 transition hover:text-[#246078] dark:text-slate-500 dark:hover:text-teal-300"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Confirm Password
              </label>
              <div className={fieldStyle}>
                <Lock size={18} className="shrink-0 text-slate-400 dark:text-slate-500" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Confirm your password"
                  required
                  autoComplete="new-password"
                  className={inputStyle}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="text-slate-400 transition hover:text-[#246078] dark:text-slate-500 dark:hover:text-teal-300"
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
{error && (
  <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
    {error}
  </div>
)}
            <button
              type="submit"
              className="group flex w-full items-center justify-center gap-2 rounded-xl bg-[#246078] py-3.5 text-sm font-semibold text-white shadow-md shadow-sky-900/10 transition hover:bg-[#1d5269] active:scale-[0.99] dark:bg-[#287f82] dark:hover:bg-[#329b98]"
            >
              Create Account<button
  type="submit"
  disabled={loading}
  className="group flex w-full items-center justify-center gap-2 rounded-xl bg-[#246078] py-3.5 text-sm font-semibold text-white shadow-md transition hover:bg-[#1d5269] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#287f82] dark:hover:bg-[#329b98]"
>
  {loading ? 'Creating Account...' : 'Create Account'}
  {!loading && <ArrowRight size={17} />}
</button>
              <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-slate-500 dark:text-slate-400">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-[#218f89] transition hover:text-[#176f6b] dark:text-teal-400 dark:hover:text-teal-300"
            >
              Login
            </Link>
          </p>

          <p className="mt-8 text-center text-xs text-slate-400 dark:text-slate-500">
            © 2026 QueryCraft. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  )
}

export default Signup
