
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Database,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Code2,
} from 'lucide-react'

function Login() {
  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    alert('Login UI is working! Backend integration is coming next.')
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#09090f] px-4 py-10 text-white">

      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-white/10 bg-[#11111c] shadow-2xl md:grid-cols-2">

        {/* Branding */}
        <div className="hidden flex-col justify-between bg-gradient-to-br from-violet-950 via-[#20113d] to-[#11111c] p-10 md:flex">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-600">
                <Database size={23} />
              </div>
              <div>
                <h1 className="text-xl font-bold">QueryCraft</h1>
                <p className="text-xs text-violet-300">AI SQL Learning Platform</p>
              </div>
            </div>

            <div className="mt-24">
              <Code2 size={45} className="mb-6 text-violet-300" />
              <h2 className="text-4xl font-bold leading-tight">
                Welcome Back.
                <br />
                Keep Building.
              </h2>
              <p className="mt-5 max-w-sm text-sm leading-7 text-gray-400">
                Continue learning SQL, solve challenges and track your progress with QueryCraft AI.
              </p>
            </div>
          </div>

          <p className="text-sm text-gray-400">
            Learn · Practice · Improve
          </p>
        </div>

        {/* Login form */}
        <div className="flex flex-col justify-center p-6 sm:p-10 md:p-12">

          <div className="mb-9 flex items-center gap-3 md:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600">
              <Database size={21} />
            </div>
            <h1 className="font-bold">QueryCraft</h1>
          </div>

          <div className="mb-8">
            <p className="mb-2 text-sm font-medium text-violet-400">
              WELCOME BACK
            </p>
            <h2 className="text-3xl font-bold">Login to your account</h2>
            <p className="mt-2 text-sm text-gray-400">
              Enter your details to continue learning.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">

            <div>
              <label className="mb-2 block text-sm text-gray-300">
                Email Address
              </label>
              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#09090f] px-4 focus-within:border-violet-500">
                <Mail size={18} className="text-gray-500" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  autoComplete="email"
                  className="w-full bg-transparent py-3 text-sm outline-none placeholder:text-gray-600"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm text-gray-300">
                Password
              </label>
              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#09090f] px-4 focus-within:border-violet-500">
                <Lock size={18} className="text-gray-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  autoComplete="current-password"
                  className="w-full bg-transparent py-3 text-sm outline-none placeholder:text-gray-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-gray-500 hover:text-white"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 text-gray-400">
                <input type="checkbox" className="accent-violet-500" />
                Remember me
              </label>
              <button
                type="button"
                onClick={() => alert('Password recovery will be added later.')}
                className="text-violet-400 hover:text-violet-300"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 py-3.5 text-sm font-semibold transition hover:bg-violet-500"
            >
              Login <ArrowRight size={17} />
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-gray-400">
            Don't have an account?{' '}
            <Link
              to="/"
              className="font-semibold text-violet-400 hover:text-violet-300"
            >
              Sign Up
            </Link>
          </p>

          <p className="mt-8 text-center text-xs text-gray-600">
            © 2026 QueryCraft AI. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  )
}

export default Login
