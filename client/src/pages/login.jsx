
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { cacheAuthenticatedTheme } from '../utils/themePreference'
import {
  Database,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Code2,
  Sparkles,
} from 'lucide-react'

function Login() {
  const navigate = useNavigate()
  const location = useLocation()

  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    try {
      setLoading(true)

      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/auth/login`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email,
            password,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Login failed.')
      }

      if (!data.token) {
        throw new Error('Authentication token was not received.')
      }

      // Save JWT token and user information
      localStorage.setItem('querycraft_token', data.token)

      if (data.user) {
        localStorage.setItem(
          'querycraft_user',
          JSON.stringify(data.user)
        )
        cacheAuthenticatedTheme(data.user)
      }

      const requestedLocation = location.state?.from
      const requestedPath = typeof requestedLocation === 'string'
        ? requestedLocation
        : requestedLocation?.pathname
          ? `${requestedLocation.pathname}${requestedLocation.search || ''}${requestedLocation.hash || ''}`
          : '/dashboard'
      navigate(requestedPath.startsWith('/') && !requestedPath.startsWith('//') ? requestedPath : '/dashboard', { replace: true })

    } catch (error) {
      setError(error.message || 'Unable to connect to the server.')
    } finally {
      setLoading(false)
    }
  }

  const fieldStyle =
    'flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 transition focus-within:border-teal-600 focus-within:ring-2 focus-within:ring-teal-600/10 dark:border-slate-700 dark:bg-[#101e29] dark:focus-within:border-teal-400 dark:focus-within:ring-teal-400/10'

  const inputStyle =
    'w-full bg-transparent py-3.5 text-sm text-slate-800 outline-none placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-500'

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f3f6f7] px-4 py-10 text-[#18354c] dark:bg-[#0d1923] dark:text-slate-100">

      <div className="pointer-events-none absolute -left-40 top-0 h-96 w-96 rounded-full bg-teal-500/10 blur-[130px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-20 h-96 w-96 rounded-full bg-sky-600/10 blur-[130px]" />

      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5 dark:border-slate-700 dark:bg-[#172a36] dark:shadow-black/30 md:grid-cols-2">

        {/* Branding section */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-[#eaf3f3] p-10 dark:bg-[#142432] md:flex">

          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#246078] text-white shadow-lg">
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
                <Code2 size={30} />
              </div>

              <h2 className="text-4xl font-bold leading-tight tracking-tight text-[#18354c] dark:text-white">
                Welcome Back.
                <br />
                Keep Building.
              </h2>

              <p className="mt-5 max-w-sm text-sm leading-7 text-slate-600 dark:text-slate-400">
                Continue learning SQL, solve challenges and track your progress with QueryCraft.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#dce9e8] bg-white/80 p-5 dark:border-slate-700 dark:bg-white/[0.04]">
            <Sparkles className="mb-3 text-[#229b94] dark:text-teal-300" size={22} />
            <p className="text-sm font-semibold text-[#18354c] dark:text-slate-200">
              Every query takes you one step closer to mastering SQL.
            </p>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Learn · Practice · Improve
            </p>
          </div>

          <div className="pointer-events-none absolute -bottom-20 -right-20 h-64 w-64 rounded-full border border-teal-600/10 dark:border-teal-300/10" />
        </div>

        {/* Login form */}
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
              WELCOME BACK
            </p>

            <h2 className="text-3xl font-bold tracking-tight text-[#18354c] dark:text-white">
              Login to your account
            </h2>

            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Enter your details to continue learning.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">

            {/* Email */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Email Address
              </label>

              <div className={fieldStyle}>
                <Mail size={18} className="shrink-0 text-slate-400 dark:text-slate-500" />

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  autoComplete="email"
                  className={inputStyle}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Password
              </label>

              <div className={fieldStyle}>
                <Lock size={18} className="shrink-0 text-slate-400 dark:text-slate-500" />

                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  autoComplete="current-password"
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

            {/* Error message */}
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
                {error}
              </div>
            )}

            {/* Remember me */}
            <div className="flex items-center justify-between text-xs">
              <label className="flex cursor-pointer items-center gap-2 text-slate-500 dark:text-slate-400">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300 accent-[#218f89]"
                />
                Remember me
              </label>

              <button
                type="button"
                onClick={() => alert('Password recovery will be added later.')}
                className="font-medium text-[#218f89] transition hover:text-[#176f6b] dark:text-teal-400 dark:hover:text-teal-300"
              >
                Forgot password?
              </button>
            </div>

            {/* Login button */}
            <button
              type="submit"
              disabled={loading}
              className="group flex w-full items-center justify-center gap-2 rounded-xl bg-[#246078] py-3.5 text-sm font-semibold text-white shadow-md transition hover:bg-[#1d5269] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#287f82] dark:hover:bg-[#329b98]"
            >
              {loading ? 'Logging in...' : 'Login'}
              {!loading && (
                <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
              )}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Don't have an account?{' '}
            <Link
              to="/"
              className="font-semibold text-[#218f89] transition hover:text-[#176f6b] dark:text-teal-400 dark:hover:text-teal-300"
            >
              Sign Up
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

export default Login
