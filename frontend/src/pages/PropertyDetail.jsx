import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  ArrowLeft,
  BadgeCheck,
  Bath,
  BedDouble,
  Building2,
  CalendarClock,
  CalendarPlus,
  Clock,
  ChevronRight,
  ClipboardList,
  Compass,
  Heart,
  Loader2,
  MapPin,
  Pencil,
  Phone,
  Ruler,
  ShieldCheck,
  Share2,
  Sparkles,
  Tag,
  Wrench,
  X,
  Zap,
} from 'lucide-react'
import { getPropertyVisual } from '../data/propertyVisuals.js'

const BUSINESS_START_HOUR = 9
const BUSINESS_END_HOUR = 17
const TIME_SLOTS = Array.from({ length: (BUSINESS_END_HOUR - BUSINESS_START_HOUR) * 2 + 1 }, (_, i) => {
  const totalMinutes = BUSINESS_START_HOUR * 60 + i * 30
  const hour = Math.floor(totalMinutes / 60)
  const minute = totalMinutes % 60
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
})

function getDateInputValue(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function splitScheduleValue(value) {
  const [date = '', timeWithSeconds = ''] = String(value || '').split('T')
  return {
    date,
    time: timeWithSeconds.slice(0, 5),
  }
}

function buildScheduleValue(date, time) {
  return date && time ? `${date}T${time}` : ''
}

function formatTimeLabel(time) {
  const [hourText, minuteText] = time.split(':')
  const hour = Number(hourText)
  const period = hour >= 12 ? 'PM' : 'AM'
  const displayHour = hour % 12 || 12
  return `${displayHour}:${minuteText} ${period}`
}

function isTimeInBusinessHours(time) {
  const [hourText, minuteText] = String(time || '').split(':')
  const hour = Number(hourText)
  const minute = Number(minuteText)
  if (!Number.isInteger(hour) || !Number.isInteger(minute)) return false
  const minutes = hour * 60 + minute
  return minutes >= BUSINESS_START_HOUR * 60 && minutes <= BUSINESS_END_HOUR * 60
}

function isPastSchedule(date, time) {
  if (!date || !time) return false
  return new Date(`${date}T${time}:00`) <= new Date()
}

function getScheduleValidationError(value) {
  const { date, time } = splitScheduleValue(value)
  if (!date || !time) return 'Please pick a preferred date and time.'
  if (date < getDateInputValue()) return 'Please choose today or a future date.'
  if (!isTimeInBusinessHours(time)) return 'Please choose a time between 9:00 AM and 5:00 PM.'
  if (isPastSchedule(date, time)) return 'Please choose a future appointment time.'
  return ''
}

function formatScheduleDisplay(value) {
  const { date, time } = splitScheduleValue(value)
  if (!date || !time) return 'Select a date and time'
  try {
    return new Intl.DateTimeFormat('en-BD', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(`${date}T${time}:00`))
  } catch {
    return `${date} at ${formatTimeLabel(time)}`
  }
}

function formatBdt(value) {
  if (value === null || value === undefined || value === '') return '—'
  const n = Number(String(value).replace(/,/g, ''))
  if (!Number.isFinite(n)) return String(value)
  try {
    return new Intl.NumberFormat('en-BD', {
      style: 'currency',
      currency: 'BDT',
      maximumFractionDigits: 0,
    }).format(n)
  } catch {
    return `৳ ${n.toLocaleString('en-BD')}`
  }
}

function formatNum(value) {
  if (value === null || value === undefined || value === '') return '—'
  const n = Number(value)
  if (!Number.isFinite(n)) return String(value)
  return Number.isInteger(n) ? String(n) : n.toFixed(n % 1 === 0 ? 0 : 1)
}

function toInt(value) {
  const n = Number(value)
  return Number.isFinite(n) ? Math.trunc(n) : 0
}

const AMENITY_FIELDS = [
  {
    key: 'relaxation_amenity_count',
    label: 'Relaxation',
    description: 'Gym, pool & leisure',
    accent: 'from-sky-100 to-cyan-100 text-sky-700',
    icon: Sparkles,
  },
  {
    key: 'security_amenity_count',
    label: 'Security',
    description: 'CCTV, guards & access',
    accent: 'from-emerald-100 to-teal-100 text-emerald-700',
    icon: ShieldCheck,
  },
  {
    key: 'maintenance_or_cleaning_amenity_count',
    label: 'Maintenance',
    description: 'Cleaning & upkeep',
    accent: 'from-amber-100 to-orange-100 text-amber-700',
    icon: Wrench,
  },
  {
    key: 'social_amenity_count',
    label: 'Social',
    description: 'Community spaces',
    accent: 'from-violet-100 to-fuchsia-100 text-violet-700',
    icon: BadgeCheck,
  },
  {
    key: 'expendable_amenity_count',
    label: 'Expendables',
    description: 'Consumables included',
    accent: 'from-rose-100 to-pink-100 text-rose-700',
    icon: ClipboardList,
  },
  {
    key: 'service_staff_amenity_count',
    label: 'Service staff',
    description: 'On-site personnel',
    accent: 'from-indigo-100 to-blue-100 text-indigo-700',
    icon: Building2,
  },
  {
    key: 'unclassify_amenity_count',
    label: 'Other amenities',
    description: 'Extras & uncategorized',
    accent: 'from-slate-100 to-zinc-100 text-slate-700',
    icon: Compass,
  },
]

function HeroStat({ label, value, sub }) {
  return (
    <div className="min-w-[110px] rounded-2xl bg-white/10 px-4 py-3 text-white backdrop-blur-sm ring-1 ring-white/15">
      <div className="text-[11px] font-medium uppercase tracking-wider text-white/75">{label}</div>
      <div className="mt-1 text-xl font-semibold leading-tight">{value}</div>
      {sub ? <div className="mt-0.5 text-[11px] text-white/70">{sub}</div> : null}
    </div>
  )
}

function DetailRow({ label, value }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-slate-100 py-3 last:border-0 sm:flex-row sm:items-center sm:justify-between">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="text-sm font-medium text-slate-900">{value || '—'}</dd>
    </div>
  )
}

function ScheduleDateTimePicker({ idPrefix, value, onChange, autoFocus = false }) {
  const today = getDateInputValue()
  const { date, time } = splitScheduleValue(value)

  function handleDateChange(nextDate) {
    if (!nextDate) {
      onChange('')
      return
    }
    const nextTime = nextDate >= today && time && !isPastSchedule(nextDate, time) ? time : ''
    onChange(nextTime ? buildScheduleValue(nextDate, nextTime) : `${nextDate}T`)
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-3 shadow-sm">
      <label
        htmlFor={`${idPrefix}-date`}
        className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500"
      >
        <CalendarClock size={14} aria-hidden className="text-teal-600" />
        Preferred date
      </label>
      <div className="mt-2 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
        <input
          id={`${idPrefix}-date`}
          type="date"
          required
          autoFocus={autoFocus}
          min={today}
          value={date}
          onChange={(e) => handleDateChange(e.target.value)}
          className="h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 shadow-inner outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
        />
        <div className="rounded-xl bg-teal-50 px-3 py-2 text-xs font-medium text-teal-800 ring-1 ring-teal-100">
          {formatScheduleDisplay(value)}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
        <Clock size={14} aria-hidden className="text-teal-600" />
        Time slot
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
        {TIME_SLOTS.map((slot) => {
          const disabled = !date || date < today || isPastSchedule(date, slot)
          const selected = time === slot
          return (
            <button
              key={slot}
              type="button"
              disabled={disabled}
              onClick={() => onChange(buildScheduleValue(date, slot))}
              className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-teal-200 ${
                selected
                  ? 'border-teal-500 bg-teal-500 text-white shadow-sm'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:bg-teal-50'
              } disabled:cursor-not-allowed disabled:border-slate-100 disabled:bg-slate-50 disabled:text-slate-300 disabled:shadow-none`}
            >
              {formatTimeLabel(slot)}
            </button>
          )
        })}
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
        Appointments are available from 9:00 AM to 5:00 PM. Past dates and past
        time slots are disabled automatically.
      </p>
    </div>
  )
}

export default function PropertyDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [item, setItem] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [scheduleView, setScheduleView] = useState('confirm')
  const [scheduleForm, setScheduleForm] = useState({
    name: '',
    phone: '',
    email: '',
    preferredDate: '',
    note: '',
  })
  const [scheduling, setScheduling] = useState(false)

  useEffect(() => {
    if (!scheduleOpen) return
    function onKey(e) {
      if (e.key === 'Escape') closeSchedule()
    }
    window.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scheduleOpen])

  function openSchedule() {
    setScheduleView('confirm')
    setScheduleOpen(true)
  }

  function closeSchedule() {
    if (scheduling) return
    setScheduleOpen(false)
    setScheduleView('confirm')
  }

  function handleQuickSchedule() {
    setScheduleView('quick')
  }

  async function handleSubmitQuick(e) {
    e.preventDefault()
    const scheduleError = getScheduleValidationError(scheduleForm.preferredDate)
    if (scheduleError) {
      toast.error(scheduleError)
      return
    }
    setScheduling(true)
    try {
      const meRes = await fetch('/api/auth/me', { credentials: 'include' })
      if (!meRes.ok) {
        toast.error('Please log in to use Quick Schedule.')
        return
      }
      const { user } = await meRes.json()
      const res = await fetch('/api/schedule', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          propertyId: id,
          name: user.name,
          phone: user.phone,
          email: user.email,
          preferredDate: scheduleForm.preferredDate,
          note: scheduleForm.note.trim(),
          scheduleType: 'quick',
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Scheduling failed.')
      setScheduleOpen(false)
      setScheduleView('confirm')
      setScheduleForm((prev) => ({ ...prev, preferredDate: '', note: '' }))
      toast.success('Visit scheduled! We will be in touch shortly.')
    } catch (err) {
      toast.error(err.message || 'Something went wrong. Please try again.')
    } finally {
      setScheduling(false)
    }
  }

  async function handleSubmitNewInfo(e) {
    e.preventDefault()
    const email = scheduleForm.email.trim()
    if (!scheduleForm.name.trim() || !scheduleForm.phone.trim() || !email) {
      toast.error('Please fill in your name, phone, and email.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error('Please enter a valid email address.')
      return
    }
    const scheduleError = getScheduleValidationError(scheduleForm.preferredDate)
    if (scheduleError) {
      toast.error(scheduleError)
      return
    }
    setScheduling(true)
    try {
      const res = await fetch('/api/schedule', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          propertyId: id,
          name: scheduleForm.name.trim(),
          phone: scheduleForm.phone.trim(),
          email,
          preferredDate: scheduleForm.preferredDate,
          note: scheduleForm.note.trim(),
          scheduleType: 'new_info',
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Scheduling failed.')
      setScheduleOpen(false)
      setScheduleView('confirm')
      setScheduleForm({ name: '', phone: '', email: '', preferredDate: '', note: '' })
      toast.success('Visit scheduled! We will be in touch shortly.')
    } catch (err) {
      toast.error(err.message || 'Something went wrong. Please try again.')
    } finally {
      setScheduling(false)
    }
  }

  useEffect(() => {
    if (!id) return
    const ac = new AbortController()
    let cancelled = false

    async function load() {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch(`/api/properties/${encodeURIComponent(id)}`, { signal: ac.signal })
        const text = await res.text()
        if (!res.ok) {
          let msg = text
          try {
            const j = JSON.parse(text)
            if (j.error) msg = j.error
          } catch {
            /* keep raw */
          }
          throw new Error(msg || `Request failed (${res.status})`)
        }
        const data = JSON.parse(text)
        if (!cancelled) setItem(data.item || null)
      } catch (e) {
        if (e.name === 'AbortError') return
        if (!cancelled) {
          setError(e.message || 'Failed to load property.')
          setItem(null)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
      ac.abort()
    }
  }, [id])

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
        <div className="flex items-center gap-2 text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin text-teal-600" aria-hidden />
          Loading property…
        </div>
        <div className="mt-8 h-72 animate-pulse rounded-3xl bg-slate-100" />
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-100" />
          ))}
        </div>
      </div>
    )
  }

  if (error || !item) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-8 text-center">
          <h1 className="text-xl font-semibold text-rose-800">Property not found</h1>
          <p className="mt-2 text-sm text-rose-700">
            {error || "We couldn't find that listing. It may have been removed."}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="rounded-lg border border-rose-300 px-4 py-2 text-sm font-medium text-rose-800 hover:bg-rose-100"
            >
              Go back
            </button>
            <Link
              to="/properties"
              className="rounded-lg bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-800"
            >
              Browse properties
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const visual = getPropertyVisual(item.building_type)
  const Icon = visual.icon
  const isRent = String(item.purpose || '').toLowerCase() === 'rent'

  const totalAmenities = AMENITY_FIELDS.reduce((sum, a) => sum + toInt(item[a.key]), 0)

  const locationParts = [item.zone, item.locality, item.city, item.division].filter(Boolean)
  const breadcrumbCity = item.city || item.division || 'Bangladesh'

  return (
    <div className="bg-slate-50">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
        <nav className="mb-4 flex flex-wrap items-center gap-1 text-xs font-medium text-slate-500">
          <Link to="/" className="hover:text-teal-700">
            Home
          </Link>
          <ChevronRight size={12} aria-hidden />
          <Link to="/properties" className="hover:text-teal-700">
            Properties
          </Link>
          <ChevronRight size={12} aria-hidden />
          <span className="text-slate-700">{breadcrumbCity}</span>
          <ChevronRight size={12} aria-hidden />
          <span className="truncate text-slate-400">#{item.id}</span>
        </nav>

        <Link
          to="/properties"
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-teal-700"
        >
          <ArrowLeft size={16} aria-hidden />
          Back to listings
        </Link>

        <section
          className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${visual.gradient} px-6 py-10 text-white shadow-xl sm:px-10 sm:py-12`}
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-40"
            style={{
              backgroundImage:
                'radial-gradient(circle at 20% 15%, rgba(255,255,255,0.55) 0, transparent 45%), radial-gradient(circle at 85% 85%, rgba(255,255,255,0.35) 0, transparent 45%)',
            }}
            aria-hidden
          />
          <Icon
            size={220}
            strokeWidth={1.1}
            className="pointer-events-none absolute -right-6 -top-6 hidden text-white/15 sm:block"
            aria-hidden
          />

          <div className="relative flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wider">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-emerald-700">
              <BadgeCheck size={12} aria-hidden />
              {item.purpose || 'Listing'}
            </span>
            {item.building_nature ? (
              <span className="inline-flex rounded-full bg-slate-900/40 px-3 py-1 text-white backdrop-blur-sm">
                {item.building_nature}
              </span>
            ) : null}
            {item.building_type ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-white backdrop-blur-sm ring-1 ring-white/30">
                <Tag size={11} aria-hidden />
                {item.building_type}
              </span>
            ) : null}
          </div>

          <h1 className="relative mt-4 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            {item.building_type || 'Property'}
            {item.zone ? <span className="text-white/85"> in {item.zone}</span> : null}
          </h1>

          <p className="relative mt-2 flex items-start gap-1.5 text-sm text-white/90 sm:text-base">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span>{locationParts.join(' · ') || 'Location unavailable'}</span>
          </p>

          <div className="relative mt-7 flex flex-wrap items-center gap-3">
            <div className="rounded-2xl bg-white/15 px-5 py-3 text-white shadow-sm ring-1 ring-white/25 backdrop-blur-sm">
              <div className="text-[11px] font-medium uppercase tracking-wider text-white/80">
                {isRent ? 'Monthly rent' : 'Asking price'}
              </div>
              <div className="mt-0.5 text-3xl font-bold leading-tight">{formatBdt(item.price)}</div>
            </div>
            <HeroStat label="Area" value={`${formatNum(item.area)}`} sub="sq ft" />
            <HeroStat label="Bedrooms" value={formatNum(item.num_bed_rooms)} />
            <HeroStat label="Bathrooms" value={formatNum(item.num_bath_rooms)} />
          </div>
        </section>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
              <h2 className="text-lg font-semibold text-slate-900">Property overview</h2>
              {item.property_overview ? (
                <p className="mt-3 text-sm leading-relaxed text-slate-700 sm:text-[15px]">
                  {item.property_overview}
                </p>
              ) : (
                <p className="mt-3 text-sm italic text-slate-500">
                  No overview was provided for this listing.
                </p>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
              <h2 className="text-lg font-semibold text-slate-900">Key features</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white text-teal-700 shadow-sm">
                    <BedDouble size={18} aria-hidden />
                  </span>
                  <div>
                    <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      Bedrooms
                    </div>
                    <div className="text-base font-semibold text-slate-900">
                      {formatNum(item.num_bed_rooms)}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white text-teal-700 shadow-sm">
                    <Bath size={18} aria-hidden />
                  </span>
                  <div>
                    <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      Bathrooms
                    </div>
                    <div className="text-base font-semibold text-slate-900">
                      {formatNum(item.num_bath_rooms)}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white text-teal-700 shadow-sm">
                    <Ruler size={18} aria-hidden />
                  </span>
                  <div>
                    <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      Area
                    </div>
                    <div className="text-base font-semibold text-slate-900">
                      {formatNum(item.area)}
                      {item.area != null && item.area !== '' ? ' sq ft' : ''}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white text-teal-700 shadow-sm">
                    <Building2 size={18} aria-hidden />
                  </span>
                  <div>
                    <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      Type
                    </div>
                    <div className="text-base font-semibold text-slate-900">
                      {item.building_type || '—'}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-lg font-semibold text-slate-900">Amenities</h2>
                <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  {totalAmenities} total
                </span>
              </div>
              {totalAmenities === 0 ? (
                <p className="mt-3 text-sm italic text-slate-500">
                  No amenity information has been recorded for this listing.
                </p>
              ) : (
                <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {AMENITY_FIELDS.map((a) => {
                    const count = toInt(item[a.key])
                    const A = a.icon
                    return (
                      <li
                        key={a.key}
                        className={`relative overflow-hidden rounded-xl border border-slate-200 bg-gradient-to-br ${a.accent} p-4 ${
                          count === 0 ? 'opacity-60' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <A size={18} aria-hidden />
                          <span className="text-2xl font-bold leading-none">{count}</span>
                        </div>
                        <div className="mt-3 text-sm font-semibold text-slate-900">{a.label}</div>
                        <div className="text-xs text-slate-600">{a.description}</div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
              <h2 className="text-lg font-semibold text-slate-900">Full description</h2>
              {item.property_description ? (
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700 sm:text-[15px]">
                  {item.property_description}
                </p>
              ) : (
                <p className="mt-3 text-sm italic text-slate-500">
                  This listing does not include an extended description.
                </p>
              )}
            </section>
          </div>

          <aside className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900">Location</h2>
              <p className="mt-1 text-sm text-slate-600">
                Geographic hierarchy from broad to specific.
              </p>
              <dl className="mt-4">
                <DetailRow label="Division" value={item.division} />
                <DetailRow label="City" value={item.city} />
                <DetailRow label="Zone" value={item.zone} />
                <DetailRow label="Locality" value={item.locality} />
                <DetailRow label="Address" value={item.address} />
              </dl>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900">Listing facts</h2>
              <dl className="mt-4">
                <DetailRow label="Listing ID" value={item.id} />
                <DetailRow label="Purpose" value={item.purpose} />
                <DetailRow label="Nature" value={item.building_nature} />
                <DetailRow label="Type" value={item.building_type} />
                <DetailRow
                  label="Price per sq ft"
                  value={(() => {
                    const p = Number(String(item.price ?? '').replace(/,/g, ''))
                    const a = Number(item.area)
                    if (!Number.isFinite(p) || !Number.isFinite(a) || a <= 0) return '—'
                    return formatBdt(p / a)
                  })()}
                />
              </dl>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white shadow-lg">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500 text-white">
                  <BadgeCheck size={14} aria-hidden />
                </span>
                <h2 className="text-base font-semibold">Interested in this property?</h2>
              </div>
              <p className="mt-2 text-sm text-slate-200">
                Connect with the lister or ask our AI to compare similar properties for you.
              </p>
              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-teal-400 px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:brightness-105"
                >
                  <Phone size={15} aria-hidden />
                  Contact lister
                </button>
                <button
                  type="button"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-white/40 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  <Heart size={15} aria-hidden />
                  Save to favorites
                </button>
                <button
                  type="button"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 px-4 py-2.5 text-sm font-medium text-white/85 transition hover:bg-white/5"
                >
                  <Share2 size={15} aria-hidden />
                  Share listing
                </button>
              </div>
            </section>
          </aside>
        </div>
      </div>

      <button
        type="button"
        onClick={openSchedule}
        aria-label="Schedule a visit"
        className="group fixed bottom-6 left-6 z-50 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-teal-500 to-emerald-500 px-5 py-3.5 text-sm font-semibold text-white shadow-xl ring-1 ring-white/20 transition hover:from-teal-600 hover:to-emerald-600 hover:shadow-2xl focus:outline-none focus:ring-2 focus:ring-teal-300 focus:ring-offset-2 sm:px-6"
      >
        <CalendarClock size={18} aria-hidden className="transition group-hover:rotate-[-6deg]" />
        <span>Schedule</span>
      </button>

      {scheduleOpen ? (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center px-4 pb-6 pt-12 sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="schedule-dialog-title"
        >
          <button
            type="button"
            aria-label="Close schedule dialog"
            onClick={closeSchedule}
            disabled={scheduling}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition disabled:cursor-not-allowed"
          />

          <div className="relative max-h-[calc(100vh-3rem)] w-full max-w-md overflow-y-auto rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-6 py-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-teal-100 to-emerald-100 text-emerald-700">
                  <CalendarPlus size={18} aria-hidden />
                </span>
                <div>
                  <h2 id="schedule-dialog-title" className="text-base font-semibold text-slate-900">
                    Confirm request
                  </h2>
                  <p className="text-xs text-slate-500">
                    {scheduleView === 'confirm'
                      ? 'How would you like to schedule a visit?'
                      : scheduleView === 'quick'
                        ? 'Pick a date and time — we will use your existing info.'
                        : 'Share your details and we will get back to you.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeSchedule}
                disabled={scheduling}
                aria-label="Close"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <X size={16} aria-hidden />
              </button>
            </div>

            {scheduleView === 'confirm' && (
              <div className="px-6 py-5">
                <p className="text-sm text-slate-600">
                  You're scheduling a visit for{' '}
                  <span className="font-semibold text-slate-900">
                    {item.building_type || 'this property'}
                  </span>
                  {item.zone ? <> in <span className="font-semibold text-slate-900">{item.zone}</span></> : null}
                  . Choose how to proceed.
                </p>

                <div className="mt-5 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => setScheduleView('form')}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 transition hover:border-slate-400 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300"
                  >
                    <Pencil size={15} aria-hidden />
                    Enter new information
                  </button>

                  <div className="group relative">
                    <button
                      type="button"
                      onClick={handleQuickSchedule}
                      disabled={scheduling}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:from-teal-600 hover:to-emerald-600 focus:outline-none focus:ring-2 focus:ring-teal-300 disabled:cursor-not-allowed disabled:opacity-70"
                      aria-describedby="quick-schedule-tooltip"
                    >
                      {scheduling ? (
                        <Loader2 size={15} aria-hidden className="animate-spin" />
                      ) : (
                        <Zap size={15} aria-hidden />
                      )}
                      Quick Schedule
                    </button>
                    <span
                      id="quick-schedule-tooltip"
                      role="tooltip"
                      className="pointer-events-none absolute left-1/2 top-full z-10 mt-2 w-max max-w-[240px] -translate-x-1/2 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
                    >
                      Requests schedule with existing information
                      <span
                        aria-hidden
                        className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-slate-900"
                      />
                    </span>
                  </div>
                </div>

                <p className="mt-4 text-[11px] leading-relaxed text-slate-400">
                  Quick Schedule uses the contact details on your account. Choose
                  "Enter new information" to provide alternate details for this request.
                </p>
              </div>
            )}

            {scheduleView === 'quick' && (
              <form onSubmit={handleSubmitQuick} className="px-6 py-5">
                <div className="rounded-lg border border-emerald-100 bg-emerald-50/60 px-3 py-2.5 text-xs text-emerald-800">
                  <span className="font-semibold">Using your existing info.</span>{' '}
                  Just let us know when you'd like to visit.
                </div>

                <div className="mt-4">
                  <ScheduleDateTimePicker
                    idPrefix="quick-schedule"
                    value={scheduleForm.preferredDate}
                    autoFocus
                    onChange={(preferredDate) =>
                      setScheduleForm((prev) => ({ ...prev, preferredDate }))
                    }
                  />
                </div>

                <div className="mt-4">
                  <label htmlFor="quick-schedule-note" className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Note <span className="text-slate-400">(optional)</span>
                  </label>
                  <textarea
                    id="quick-schedule-note"
                    rows={2}
                    value={scheduleForm.note}
                    onChange={(e) =>
                      setScheduleForm((prev) => ({ ...prev, note: e.target.value }))
                    }
                    className="mt-1 w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                    placeholder="Anything the lister should know?"
                  />
                </div>

                <div className="mt-5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setScheduleView('confirm')}
                    disabled={scheduling}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <ArrowLeft size={14} aria-hidden />
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={scheduling}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-teal-500 to-emerald-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:from-teal-600 hover:to-emerald-600 focus:outline-none focus:ring-2 focus:ring-teal-300 disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {scheduling ? (
                      <Loader2 size={15} aria-hidden className="animate-spin" />
                    ) : (
                      <Zap size={15} aria-hidden />
                    )}
                    Confirm Quick Schedule
                  </button>
                </div>
              </form>
            )}

            {scheduleView === 'form' && (
              <form onSubmit={handleSubmitNewInfo} className="px-6 py-5">
                <div className="space-y-3">
                  <div>
                    <label htmlFor="schedule-name" className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      Full name
                    </label>
                    <input
                      id="schedule-name"
                      type="text"
                      required
                      value={scheduleForm.name}
                      onChange={(e) =>
                        setScheduleForm((prev) => ({ ...prev, name: e.target.value }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                      placeholder="Your name"
                    />
                  </div>
                  <div>
                    <label htmlFor="schedule-phone" className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      Phone
                    </label>
                    <input
                      id="schedule-phone"
                      type="tel"
                      required
                      value={scheduleForm.phone}
                      onChange={(e) =>
                        setScheduleForm((prev) => ({ ...prev, phone: e.target.value }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                      placeholder="+880 1XXX-XXXXXX"
                    />
                  </div>
                  <div>
                    <label htmlFor="schedule-email" className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      Email
                    </label>
                    <input
                      id="schedule-email"
                      type="email"
                      required
                      value={scheduleForm.email}
                      onChange={(e) =>
                        setScheduleForm((prev) => ({ ...prev, email: e.target.value }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                      placeholder="you@example.com"
                    />
                  </div>
                  <div>
                    <ScheduleDateTimePicker
                      idPrefix="schedule"
                      value={scheduleForm.preferredDate}
                      onChange={(preferredDate) =>
                        setScheduleForm((prev) => ({ ...prev, preferredDate }))
                      }
                    />
                  </div>
                  <div>
                    <label htmlFor="schedule-note" className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      Note <span className="text-slate-400">(optional)</span>
                    </label>
                    <textarea
                      id="schedule-note"
                      rows={2}
                      value={scheduleForm.note}
                      onChange={(e) =>
                        setScheduleForm((prev) => ({ ...prev, note: e.target.value }))
                      }
                      className="mt-1 w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                      placeholder="Anything the lister should know?"
                    />
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setScheduleView('confirm')}
                    disabled={scheduling}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <ArrowLeft size={14} aria-hidden />
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={scheduling}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-700 disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {scheduling ? (
                      <Loader2 size={15} aria-hidden className="animate-spin" />
                    ) : (
                      <CalendarPlus size={15} aria-hidden />
                    )}
                    Submit request
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}
