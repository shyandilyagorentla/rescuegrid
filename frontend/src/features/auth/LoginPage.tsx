import { useState } from 'react'
import type { FormEvent } from 'react'

import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  LoaderCircle,
  AlertCircle,
} from 'lucide-react'

import { Link, Navigate, useNavigate } from 'react-router'
import axios from 'axios'

import { useAuth } from './AuthContext'
import { ROLE_DASHBOARD_PATHS } from '../../types/auth'

export default function LoginPage() {
  const navigate = useNavigate()
  const { login, user, isLoading } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (submitting) return

    setError('')
    setSubmitting(true)

    try {
      const authenticatedUser = await login({
        email: email.trim(),
        password,
      })

      navigate(
        ROLE_DASHBOARD_PATHS[authenticatedUser.role],
        { replace: true },
      )
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const status = err.response?.status

        if (status === 401 || status === 403) {
          setError('Invalid credentials or account access denied.')
        } else if (!err.response) {
          setError('Unable to connect to the server. Please try again.')
        } else if (status === 429) {
          setError('Too many login attempts. Please try again later.')
        } else {
          setError('Unable to sign in. Please try again.')
        }
      } else {
        setError('An unexpected error occurred.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070d18] text-emerald-400">
        <LoaderCircle className="animate-spin" size={32} />
      </div>
    )
  }

  if (user) {
    return (
      <Navigate
        to={ROLE_DASHBOARD_PATHS[user.role]}
        replace
      />
    )
  }

  return (
    <div className="min-h-screen bg-[#070d18] text-white">
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col px-6">

        <header className="flex h-20 items-center justify-between border-b border-white/10">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-400 text-slate-950">
              <Activity size={25} strokeWidth={2.6} />
            </div>

            <div>
              <div className="text-xl font-bold">
                RescueGrid
              </div>
              <div className="text-[11px] uppercase tracking-widest text-slate-400">
                Response Coordination
              </div>
            </div>
          </Link>
        </header>

        <main className="grid flex-1 items-center gap-16 py-12 lg:grid-cols-2">

          <section className="hidden lg:block">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-4 py-2 text-sm text-emerald-300">
              <ShieldCheck size={16} />
              Secure Platform Access
            </div>

            <h1 className="text-5xl font-bold leading-tight tracking-tight">
              Coordinate faster.
              <span className="mt-2 block text-emerald-400">
                Respond better.
              </span>
            </h1>

            <p className="mt-6 max-w-lg text-lg leading-8 text-slate-400">
              Access your dedicated RescueGrid workspace
              to report emergencies, coordinate response teams,
              and manage incident operations.
            </p>

            <div className="mt-10 space-y-4">
              {[
                'Role-based platform access',
                'Centralized emergency coordination',
                'Incident tracking and management',
                'Secure authenticated sessions',
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 text-sm text-slate-300"
                >
                  <ShieldCheck
                    size={18}
                    className="text-emerald-400"
                  />
                  {item}
                </div>
              ))}
            </div>
          </section>

          <section className="mx-auto w-full max-w-md">

            <Link
              to="/"
              className="mb-6 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
            >
              <ArrowLeft size={16} />
              Back to homepage
            </Link>

            <div className="rounded-3xl border border-white/10 bg-[#111a2b] p-7 shadow-2xl shadow-black/30 sm:p-9">

              <div className="mb-7 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-400/10 text-emerald-400">
                <LockKeyhole size={26} />
              </div>

              <h2 className="text-3xl font-bold tracking-tight">
                Welcome back
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-400">
                Sign in to your RescueGrid workspace.
              </p>

              {error && (
                <div
                  role="alert"
                  className="mt-6 flex items-start gap-3 rounded-xl border border-rose-400/20 bg-rose-400/10 p-4 text-sm text-rose-300"
                >
                  <AlertCircle size={18} className="shrink-0" />
                  {error}
                </div>
              )}

              <form
                onSubmit={handleSubmit}
                className="mt-8 space-y-5"
              >
                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-sm font-medium text-slate-300"
                  >
                    Email address
                  </label>

                  <div className="relative">
                    <Mail
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                    />

                    <input
                      id="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(event) =>
                        setEmail(event.target.value)
                      }
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-white/10 bg-[#070d18] py-3.5 pl-12 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-400/70"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="password"
                    className="mb-2 block text-sm font-medium text-slate-300"
                  >
                    Password
                  </label>

                  <div className="relative">
                    <LockKeyhole
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                    />

                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(event) =>
                        setPassword(event.target.value)
                      }
                      placeholder="Enter your password"
                      className="w-full rounded-xl border border-white/10 bg-[#070d18] py-3.5 pl-12 pr-12 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-400/70"
                    />

                    <button
                      type="button"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                      onClick={() =>
                        setShowPassword(!showPassword)
                      }
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                    >
                      {showPassword
                        ? <EyeOff size={18} />
                        : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-3.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <LoaderCircle
                        size={18}
                        className="animate-spin"
                      />
                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign in
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-7 border-t border-white/10 pt-6 text-center text-sm text-slate-400">
                New to RescueGrid?{' '}
                <Link
                  to="/register"
                  className="font-semibold text-emerald-400 hover:text-emerald-300"
                >
                  Create an account
                </Link>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-500">
              <ShieldCheck size={15} />
              Secure access to RescueGrid
            </div>

          </section>
        </main>

        <footer className="border-t border-white/10 py-6 text-center text-xs text-slate-500">
          RescueGrid — Emergency Response Coordination
        </footer>

      </div>
    </div>
  )
}
