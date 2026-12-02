
import { useState } from 'react'
import { Link } from 'react-router-dom'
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

  const handleSubmit = (e) => {
    e.preventDefault()

    if (formData.password !== formData.confirmPassword) {
      alert('Passwords do not match!')
      return
    }

    alert('Signup UI is working! Backend integration is coming next.')
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#09090f] px-4 py-10 text-white">

      {/* Background decoration */}
      <div className="pointer-events-none absolute -left-40 top-10 h-96 w-96 rounded-full bg-violet-700/10 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-20 h-96 w-96 rounded-full bg-purple-600/10 blur-[120px]" />

      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-3xl border border-white/10 bg-[#11111c] shadow-2xl md:grid-cols-2">

        {/* Left section */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-violet-950 via-[#20113d] to-[#11111c] p-10 md:flex">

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
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-violet-400/20 bg-violet-500/10">
                <Code2 size={28} className="text-violet-300" />
              </div>

              <h2 className="text-4xl font-bold leading-tight">
                Master SQL.
                <br />
                One Query at a Time.
              </h2>

              <p className="mt-5 max-w-sm text-sm leading-7 text-gray-400">
                Learn SQL, practice real-world problems and improve your database skills with your personal AI learning companion.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
            <Sparkles className="mb-3 text-violet-300" size={22} />
            <p className="text-sm font-medium">
              Your journey to becoming confident in SQL starts here.
            </p>
            <p className="mt-2 text-xs text-gray-400">
              Learn · Practice · Improve
            </p>
          </div>

          <div className="pointer-events-none absolute -bottom-20 -right-20 h-64 w-64 rounded-full border border-violet-400/10" />
        </div>

        {/* Signup form */}
        <div className="p-6 sm:p-10 md:p-12">

          <div className="mb-8 flex items-center gap-3 md:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600">
              <Database size={21} />
            </div>
            <div>
              <h1 className="font-bold">QueryCraft</h1>
              <p className="text-xs text-gray-500">AI SQL Learning Platform</p>
            </div>
          </div>

          <div className="mb-8">
            <p className="mb-2 text-sm font-medium text-violet-400">
              GET STARTED FOR FREE
            </p>
            <h2 className="text-3xl font-bold">Create your account</h2>
            <p className="mt-2 text-sm text-gray-400">
              Start your SQL learning journey today.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">

            <div>
              <label className="mb-2 block text-sm text-gray-300">
                Full Name
              </label>
              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#09090f] px-4 focus-within:border-violet-500">
                <User size={18} className="text-gray-500" />
                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  required
                  autoComplete="name"
                  className="w-full bg-transparent py-3 text-sm outline-none placeholder:text-gray-600"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm text-gray-300">
                Email Address
              </label>
              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#09090f] px-4 focus-within:border-violet-500">
                <Mail size={18} className="text-gray-500" />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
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
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Create a password"
                  required
                  minLength={8}
                  autoComplete="new-password"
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

            <div>
              <label className="mb-2 block text-sm text-gray-300">
                Confirm Password
              </label>
              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#09090f] px-4 focus-within:border-violet-500">
                <Lock size={18} className="text-gray-500" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Confirm your password"
                  required
                  autoComplete="new-password"
                  className="w-full bg-transparent py-3 text-sm outline-none placeholder:text-gray-600"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="text-gray-500 hover:text-white"
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 py-3.5 text-sm font-semibold transition hover:bg-violet-500"
            >
              Create Account <ArrowRight size={17} />
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-gray-400">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-violet-400 hover:text-violet-300"
            >
              Login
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

export default Signup
