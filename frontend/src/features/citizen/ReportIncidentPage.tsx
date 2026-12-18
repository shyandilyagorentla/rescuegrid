import { useState } from 'react'
import type { FormEvent } from 'react'

import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Crosshair,
  LoaderCircle,
  MapPin,
  Send,
} from 'lucide-react'

import { Link } from 'react-router'
import axios from 'axios'

import DashboardLayout from '../../layouts/DashboardLayout'
import { citizenNavigation } from './citizenNavigation'
import { createIncident } from '../../services/incidentService'

import type {
  IncidentSeverity,
  IncidentResponse,
} from '../../types/incident'

const severityOptions: {
  value: IncidentSeverity
  label: string
  description: string
  style: string
}[] = [
  {
    value: 'LOW',
    label: 'Low',
    description: 'Minor incident',
    style: 'border-emerald-400/50 bg-emerald-400/10 text-emerald-400',
  },
  {
    value: 'MEDIUM',
    label: 'Medium',
    description: 'Requires attention',
    style: 'border-amber-400/50 bg-amber-400/10 text-amber-400',
  },
  {
    value: 'HIGH',
    label: 'High',
    description: 'Serious situation',
    style: 'border-orange-400/50 bg-orange-400/10 text-orange-400',
  },
  {
    value: 'CRITICAL',
    label: 'Critical',
    description: 'Immediate danger',
    style: 'border-rose-400/50 bg-rose-400/10 text-rose-400',
  },
]

const inputClass =
  'w-full rounded-xl border border-white/10 bg-[#070d18] px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-400/70'

const labelClass =
  'mb-2 block text-sm font-medium text-slate-300'

export default function ReportIncidentPage() {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [locationText, setLocationText] = useState('')
  const [latitude, setLatitude] = useState('')
  const [longitude, setLongitude] = useState('')
  const [severity, setSeverity] =
    useState<IncidentSeverity>('MEDIUM')

  const [submitting, setSubmitting] = useState(false)
  const [locating, setLocating] = useState(false)
  const [locationError, setLocationError] = useState('')
  const [error, setError] = useState('')

  const [createdIncident, setCreatedIncident] =
    useState<IncidentResponse | null>(null)

  function getCurrentLocation() {
    setLocationError('')

    if (!navigator.geolocation) {
      setLocationError(
        'Geolocation is not supported by your browser.',
      )
      return
    }

    setLocating(true)

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(
          position.coords.latitude.toFixed(6),
        )

        setLongitude(
          position.coords.longitude.toFixed(6),
        )

        setLocating(false)
      },
      () => {
        setLocationError(
          'Unable to retrieve your location. Enter coordinates manually or leave them empty.',
        )

        setLocating(false)
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      },
    )
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    if (submitting || locating) return

    setError('')

    if (
      title.trim().length < 5 ||
      title.trim().length > 160
    ) {
      setError(
        'Title must contain between 5 and 160 characters.',
      )
      return
    }

    if (
      description.trim().length < 10 ||
      description.trim().length > 5000
    ) {
      setError(
        'Description must contain between 10 and 5000 characters.',
      )
      return
    }

    if (!locationText.trim()) {
      setError('Please enter the incident location.')
      return
    }

    const hasLatitude = latitude.trim() !== ''
    const hasLongitude = longitude.trim() !== ''

    if (hasLatitude !== hasLongitude) {
      setError(
        'Enter both coordinates or leave both empty.',
      )
      return
    }

    const lat = hasLatitude ? Number(latitude) : null
    const lng = hasLongitude ? Number(longitude) : null

    const coordinatePattern =
      /^-?(?:\d+)(?:\.\d{1,6})?$/

    if (
      lat !== null &&
      (
        !Number.isFinite(lat) ||
        lat < -90 ||
        lat > 90 ||
        !coordinatePattern.test(latitude.trim())
      )
    ) {
      setError(
        'Latitude must be between -90 and 90, with up to 6 decimal places.',
      )
      return
    }

    if (
      lng !== null &&
      (
        !Number.isFinite(lng) ||
        lng < -180 ||
        lng > 180 ||
        !coordinatePattern.test(longitude.trim())
      )
    ) {
      setError(
        'Longitude must be between -180 and 180, with up to 6 decimal places.',
      )
      return
    }

    setSubmitting(true)

    try {
      const incident = await createIncident({
        title: title.trim(),
        description: description.trim(),
        locationText: locationText.trim(),
        latitude: lat,
        longitude: lng,
        severity,
      })

      setCreatedIncident(incident)
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const status = err.response?.status

        if (status === 400) {
          setError(
            'Invalid incident details. Check your inputs.',
          )
        } else if (status === 401) {
          setError(
            'Your session has expired. Please sign in again.',
          )
        } else if (status === 403) {
          setError(
            'You are not authorized to report incidents.',
          )
        } else if (!err.response) {
          setError(
            'Submission could not be confirmed. Check your dashboard before trying again.',
          )
        } else {
          setError(
            'Unable to submit the incident. Check your dashboard before retrying.',
          )
        }
      } else {
        setError('An unexpected error occurred.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  function resetForm() {
    setTitle('')
    setDescription('')
    setLocationText('')
    setLatitude('')
    setLongitude('')
    setSeverity('MEDIUM')
    setError('')
    setLocationError('')
    setCreatedIncident(null)
  }

  return (
    <DashboardLayout
      title="Report Incident"
      description="Submit an emergency report for coordinator review."
      navigation={citizenNavigation}
    >
      <div className="mx-auto max-w-4xl">

        <Link
          to="/citizen"
          className="mb-6 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
        >
          <ArrowLeft size={17} />
          Back to dashboard
        </Link>

        <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4">
          <AlertCircle
            size={20}
            className="shrink-0 text-amber-400"
          />

          <p className="text-sm leading-6 text-slate-400">
            For immediate life-threatening emergencies,
            contact local emergency services directly.
            RescueGrid is not a substitute for emergency
            telephone services.
          </p>
        </div>

        {createdIncident ? (
          <section className="rounded-2xl border border-emerald-400/20 bg-[#111a2b] p-10 text-center">

            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-400/10 text-emerald-400">
              <CheckCircle2 size={42} />
            </div>

            <h2 className="text-3xl font-bold">
              Incident reported successfully
            </h2>

            <p className="mt-3 text-sm text-slate-400">
              Your report has been submitted for review.
            </p>

            <div className="mx-auto mt-7 max-w-sm space-y-3 rounded-xl bg-[#070d18] p-5 text-left text-sm">

              <div className="flex justify-between gap-4">
                <span className="text-slate-400">
                  Incident ID
                </span>
                <span>#{createdIncident.id}</span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-slate-400">
                  Status
                </span>
                <span className="text-emerald-400">
                  {createdIncident.status}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-slate-400">
                  Severity
                </span>
                <span>{createdIncident.severity}</span>
              </div>

            </div>

            <div className="mt-8 flex flex-wrap justify-center gap-3">

              <Link
                to="/citizen"
                className="rounded-xl bg-emerald-400 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-300"
              >
                View Dashboard
              </Link>

              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border border-white/10 px-6 py-3 text-sm font-semibold hover:bg-white/5"
              >
                Report Another Incident
              </button>

            </div>
          </section>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="space-y-6"
          >
            {error && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-rose-400/20 bg-rose-400/10 p-4 text-sm text-rose-300"
              >
                <AlertCircle size={19} className="shrink-0" />
                {error}
              </div>
            )}

            <fieldset
              disabled={submitting}
              className="space-y-6"
            >
              <section className="space-y-6 rounded-2xl border border-white/10 bg-[#111a2b] p-6 sm:p-8">

                <div>
                  <h2 className="text-xl font-semibold">
                    Incident information
                  </h2>

                  <p className="mt-2 text-sm text-slate-400">
                    Describe what happened as accurately
                    as possible.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="title"
                    className={labelClass}
                  >
                    Incident title *
                  </label>

                  <input
                    id="title"
                    required
                    minLength={5}
                    maxLength={160}
                    value={title}
                    onChange={(event) =>
                      setTitle(event.target.value)
                    }
                    placeholder="Enter a short incident title"
                    className={inputClass}
                  />

                  <p className="mt-2 text-right text-xs text-slate-500">
                    {title.length}/160
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="description"
                    className={labelClass}
                  >
                    Description *
                  </label>

                  <textarea
                    id="description"
                    required
                    minLength={10}
                    maxLength={5000}
                    rows={6}
                    value={description}
                    onChange={(event) =>
                      setDescription(event.target.value)
                    }
                    placeholder="Describe the incident and current situation..."
                    className={`${inputClass} resize-y`}
                  />

                  <p className="mt-2 text-right text-xs text-slate-500">
                    {description.length}/5000
                  </p>
                </div>

              </section>

              <section className="space-y-6 rounded-2xl border border-white/10 bg-[#111a2b] p-6 sm:p-8">

                <div className="flex items-center gap-3">
                  <MapPin
                    size={23}
                    className="text-emerald-400"
                  />

                  <h2 className="text-xl font-semibold">
                    Incident location
                  </h2>
                </div>

                <div>
                  <label
                    htmlFor="location"
                    className={labelClass}
                  >
                    Location or address *
                  </label>

                  <input
                    id="location"
                    required
                    maxLength={255}
                    value={locationText}
                    onChange={(event) =>
                      setLocationText(event.target.value)
                    }
                    placeholder="Street, area, city or landmark"
                    className={inputClass}
                  />
                </div>

                <button
                  type="button"
                  onClick={getCurrentLocation}
                  disabled={locating}
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/5 px-4 py-3 text-sm font-medium text-emerald-400 hover:bg-emerald-400/10 disabled:opacity-50"
                >
                  {locating ? (
                    <LoaderCircle
                      size={18}
                      className="animate-spin"
                    />
                  ) : (
                    <Crosshair size={18} />
                  )}

                  {locating
                    ? 'Retrieving location...'
                    : 'Use current location'}
                </button>

                {locationError && (
                  <p
                    role="status"
                    className="text-sm text-amber-400"
                  >
                    {locationError}
                  </p>
                )}

                <div className="grid gap-5 sm:grid-cols-2">

                  <div>
                    <label
                      htmlFor="latitude"
                      className={labelClass}
                    >
                      Latitude (optional)
                    </label>

                    <input
                      id="latitude"
                      type="number"
                      step="0.000001"
                      min="-90"
                      max="90"
                      value={latitude}
                      disabled={locating}
                      onChange={(event) =>
                        setLatitude(event.target.value)
                      }
                      placeholder="Enter latitude"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="longitude"
                      className={labelClass}
                    >
                      Longitude (optional)
                    </label>

                    <input
                      id="longitude"
                      type="number"
                      step="0.000001"
                      min="-180"
                      max="180"
                      value={longitude}
                      disabled={locating}
                      onChange={(event) =>
                        setLongitude(event.target.value)
                      }
                      placeholder="Enter longitude"
                      className={inputClass}
                    />
                  </div>

                </div>

                <p className="text-xs leading-5 text-slate-500">
                  Only use your current GPS location if
                  you are at the incident location.
                </p>

              </section>

              <section className="rounded-2xl border border-white/10 bg-[#111a2b] p-6 sm:p-8">

                <h2
                  id="severity-heading"
                  className="text-xl font-semibold"
                >
                  Incident severity *
                </h2>

                <p className="mt-2 text-sm text-slate-400">
                  Select the option that best describes
                  the situation.
                </p>

                <div
                  role="group"
                  aria-labelledby="severity-heading"
                  className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
                >
                  {severityOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={
                        severity === option.value
                      }
                      onClick={() =>
                        setSeverity(option.value)
                      }
                      className={`rounded-xl border p-5 text-left transition ${
                        severity === option.value
                          ? option.style
                          : 'border-white/10 bg-[#070d18] text-slate-400 hover:border-white/30'
                      }`}
                    >
                      <p className="font-semibold">
                        {option.label}
                      </p>

                      <p className="mt-2 text-xs">
                        {option.description}
                      </p>
                    </button>
                  ))}
                </div>

              </section>
            </fieldset>

            <div className="flex flex-wrap items-center justify-end gap-4">

              <Link
                to="/citizen"
                className="rounded-xl border border-white/10 px-6 py-3.5 text-sm text-slate-300 hover:bg-white/5"
              >
                Cancel
              </Link>

              <button
                type="submit"
                disabled={submitting || locating}
                className="flex items-center gap-2 rounded-xl bg-emerald-400 px-6 py-3.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-300 disabled:opacity-50"
              >
                {submitting ? (
                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                  />
                ) : (
                  <Send size={18} />
                )}

                {submitting
                  ? 'Submitting incident...'
                  : 'Submit Incident'}
              </button>

            </div>
          </form>
        )}

      </div>
    </DashboardLayout>
  )
}
