import { useState } from 'react'
import type { FormEvent } from 'react'

import {
  Activity,
  ArrowLeft,
  ArrowRight,
  UserRound,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ShieldCheck,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'

import { Link, Navigate } from 'react-router'
import axios from 'axios'

import { useAuth } from './AuthContext'
import { ROLE_DASHBOARD_PATHS } from '../../types/auth'

export default function RegisterPage() {
  const { register, user, isLoading } = useAuth()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    if (submitting) return

    setError('')

    if (!fullName.trim()) {
      setError('Please enter your full name.')
      return
    }

    if (password.length < 8 || password.length > 72) {
      setError('Password must contain between 8 and 72 characters.')
      return
    }

    if (new TextEncoder().encode(password).length > 72) {
      setError('Password exceeds the supported byte length.')
      return
    }

    if (!password.trim()) {
      setError('Password cannot contain only whitespace.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setSubmitting(true)

    try {
      await register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
      })

      setPassword('')
      setConfirmPassword('')
      setSuccess(true)
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const status = err.response?.status

        if (status === 409) {
          setError('An account with this email already exists.')
        } else if (status === 400) {
          setError('Please check your registration details.')
        } else if (status === 429) {
          setError('Too many requests. Please try again later.')
        } else if (!err.response) {
          setError('Unable to connect to the server.')
        } else {
          setError('Registration failed. Please try again.')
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
        <LoaderCircle size={32} className="animate-spin" />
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

  const inputClass =
    'w-full rounded-xl border border-white/10 bg-[#070d18] py-3.5 pl-12 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-400/70'

  const labelClass =
    'mb-2 block text-sm font-medium text-slate-300'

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
              Citizen Registration
            </div>

            <h1 className="text-5xl font-bold leading-tight tracking-tight">
              Stronger communities.
              <span className="mt-2 block text-emerald-400">
                Faster response.
              </span>
            </h1>

            <p className="mt-6 max-w-lg text-lg leading-8 text-slate-400">
              Join RescueGrid to report emergencies,
              track incident updates and connect with
              emergency response coordinators.
            </p>

            <div className="mt-10 space-y-4">
              {[
                'Report emergency incidents',
                'Track incident progress',
                'Access incident status history',
                'Secure personal citizen workspace',
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 text-sm text-slate-300"
                >
                  <CheckCircle2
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
              className="mb-6 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
            >
              <ArrowLeft size={16} />
              Back to homepage
            </Link>

            <div className="rounded-3xl border border-white/10 bg-[#111a2b] p-7 shadow-2xl shadow-black/30 sm:p-9">

              {success ? (
                <div className="py-8 text-center">
                  <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-400/10 text-emerald-400">
                    <CheckCircle2 size={42} />
                  </div>

                  <h2 className="text-3xl font-bold">
                    Account created
                  </h2>

                  <p className="mt-4 text-sm leading-7 text-slate-400">
                    Your RescueGrid citizen account has
                    been created successfully. You can
                    now sign in to your workspace.
                  </p>

                  <Link
                    to="/login"
                    className="mt-8 flex items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-3.5 text-sm font-bold text-slate-950 hover:bg-emerald-300"
                  >
                    Continue to sign in
                    <ArrowRight size={18} />
                  </Link>
                </div>
              ) : (
                <>
                  <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-400/10 text-emerald-400">
                    <UserRound size={26} />
                  </div>

                  <h2 className="text-3xl font-bold tracking-tight">
                    Create your account
                  </h2>

                  <p className="mt-2 text-sm text-slate-400">
                    Register as a RescueGrid citizen.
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
                    className="mt-7 space-y-5"
                  >
                    <div>
                      <label htmlFor="fullName" className={labelClass}>
                        Full name
                      </label>

                      <div className="relative">
                        <UserRound
                          size={18}
                          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                        />

                        <input
                          id="fullName"
                          type="text"
                          autoComplete="name"
                          required
                          maxLength={120}
                          value={fullName}
                          onChange={(event) =>
                            setFullName(event.target.value)
                          }
                          placeholder="Enter your full name"
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="email" className={labelClass}>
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
                          maxLength={255}
                          value={email}
                          onChange={(event) =>
                            setEmail(event.target.value)
                          }
                          placeholder="you@example.com"
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="password" className={labelClass}>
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
                          autoComplete="new-password"
                          required
                          minLength={8}
                          maxLength={72}
                          value={password}
                          onChange={(event) =>
                            setPassword(event.target.value)
                          }
                          placeholder="Minimum 8 characters"
                          className={`${inputClass} pr-12`}
                        />

                        <button
                          type="button"
                          aria-label={showPassword ? 'Hide passwords' : 'Show passwords'}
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

                    <div>
                      <label
                        htmlFor="confirmPassword"
                        className={labelClass}
                      >
                        Confirm password
                      </label>

                      <div className="relative">
                        <LockKeyhole
                          size={18}
                          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                        />

                        <input
                          id="confirmPassword"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          required
                          maxLength={72}
                          value={confirmPassword}
                          onChange={(event) =>
                            setConfirmPassword(event.target.value)
                          }
                          placeholder="Repeat your password"
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div className="flex items-start gap-3 rounded-xl border border-emerald-400/15 bg-emerald-400/5 p-3 text-xs leading-5 text-slate-400">
                      <ShieldCheck
                        size={18}
                        className="shrink-0 text-emerald-400"
                      />
                      Public registration is available
                      for citizen accounts only.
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
                          Creating account...
                        </>
                      ) : (
                        <>
                          Create account
                          <ArrowRight size={18} />
                        </>
                      )}
                    </button>
                  </form>

                  <div className="mt-6 border-t border-white/10 pt-6 text-center text-sm text-slate-400">
                    Already have an account?{' '}
                    <Link
                      to="/login"
                      className="font-semibold text-emerald-400 hover:text-emerald-300"
                    >
                      Sign in
                    </Link>
                  </div>
                </>
              )}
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
