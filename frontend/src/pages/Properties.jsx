import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowUpRight,
  BadgeCheck,
  Bath,
  BedDouble,
  ChevronLeft,
  ChevronRight,
  Loader2,
  MapPin,
  Ruler,
} from 'lucide-react'
import {
  buildingNatureOptions,
  buildingTypeOptions,
  cityOptions,
  divisionOptions,
  purposeOptions,
  zoneOptions,
} from '../data/propertyFilterOptions.js'
import { getPropertyVisual } from '../data/propertyVisuals.js'

const PAGE_SIZE_DEFAULT = 24
const PAGE_SIZE_MAX = 100

const PARAM_KEYS = [
  'page',
  'pageSize',
  'purpose',
  'building_nature',
  'building_type',
  'division',
  'city',
  'zone',
  'minPrice',
  'maxPrice',
  'minArea',
  'maxArea',
  'minBed',
  'maxBed',
  'minBath',
  'maxBath',
  'q',
]

function paramsToDraft(searchParams) {
  const d = {}
  for (const key of PARAM_KEYS) {
    d[key] = searchParams.get(key) ?? ''
  }
  if (!d.page) d.page = '1'
  if (!d.pageSize) d.pageSize = String(PAGE_SIZE_DEFAULT)
  return d
}

function draftToSearchParams(draft) {
  const next = new URLSearchParams()
  for (const key of PARAM_KEYS) {
    const v = draft[key]
    if (v === undefined || v === null || v === '') continue
    if (key === 'page' && v === '1') continue
    if (key === 'pageSize' && String(v) === String(PAGE_SIZE_DEFAULT)) continue
    next.set(key, String(v).trim())
  }
  return next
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

function SelectFilter({ label, value, onChange, options, disabled }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500 disabled:opacity-50"
      >
        <option value="">All</option>
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    </label>
  )
}

function NumberField({ label, value, onChange, placeholder, disabled }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</span>
      <input
        type="number"
        inputMode="decimal"
        min={0}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500 disabled:opacity-50"
      />
    </label>
  )
}

export default function Properties() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [draft, setDraft] = useState(() => paramsToDraft(searchParams))

  useEffect(() => {
    setDraft(paramsToDraft(searchParams))
  }, [searchParams])

  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const queryString = searchParams.toString()

  useEffect(() => {
    const ac = new AbortController()
    let cancelled = false

    async function load() {
      setLoading(true)
      setError(null)
      try {
        const qs = queryString || `page=1&pageSize=${PAGE_SIZE_DEFAULT}`
        const res = await fetch(`/api/properties?${qs}`, { signal: ac.signal })
        const text = await res.text()
        if (!res.ok) {
          let msg = text
          try {
            const j = JSON.parse(text)
            if (j.error) msg = j.error
          } catch {
            /* use raw */
          }
          throw new Error(msg || `Request failed (${res.status})`)
        }
        const data = JSON.parse(text)
        if (!cancelled) setResult(data)
      } catch (e) {
        if (e.name === 'AbortError') return
        if (!cancelled) {
          setError(e.message || 'Failed to load properties.')
          setResult(null)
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
  }, [queryString])

  const applyFilters = useCallback(() => {
    const next = draftToSearchParams({ ...draft, page: '1' })
    setSearchParams(next)
  }, [draft, setSearchParams])

  const clearFilters = useCallback(() => {
    const ps = searchParams.get('pageSize')
    const next = new URLSearchParams()
    if (ps && ps !== String(PAGE_SIZE_DEFAULT)) next.set('pageSize', ps)
    setSearchParams(next)
  }, [searchParams, setSearchParams])

  const setPage = useCallback(
    (p) => {
      const next = new URLSearchParams(searchParams)
      if (p <= 1) next.delete('page')
      else next.set('page', String(p))
      setSearchParams(next)
    },
    [searchParams, setSearchParams],
  )

  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1)
  const totalPages = result?.totalPages ?? 1
  const total = result?.total ?? 0

  const pageSizeOptions = useMemo(
    () => [12, 24, 48, 100].filter((n) => n <= PAGE_SIZE_MAX),
    [],
  )

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:py-14">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Properties</h1>
        <p className="mt-2 max-w-2xl text-slate-600">
          Browse listings with filters. Results load from the database in pages — use the sidebar to narrow
          by location, type, price, and more.
        </p>
      </div>

      <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
        <aside className="w-full shrink-0 lg:w-80">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">Filters</h2>
            <p className="mt-1 text-xs text-slate-500">Set options and click Apply. URL updates so you can share a search.</p>

            <div className="mt-5 flex flex-col gap-4">
              <SelectFilter
                label="Purpose"
                value={draft.purpose}
                onChange={(v) => setDraft((d) => ({ ...d, purpose: v }))}
                options={purposeOptions}
                disabled={loading}
              />
              <SelectFilter
                label="Building nature"
                value={draft.building_nature}
                onChange={(v) => setDraft((d) => ({ ...d, building_nature: v }))}
                options={buildingNatureOptions}
                disabled={loading}
              />
              <SelectFilter
                label="Building type"
                value={draft.building_type}
                onChange={(v) => setDraft((d) => ({ ...d, building_type: v }))}
                options={buildingTypeOptions}
                disabled={loading}
              />
              <SelectFilter
                label="Division"
                value={draft.division}
                onChange={(v) => setDraft((d) => ({ ...d, division: v }))}
                options={divisionOptions}
                disabled={loading}
              />
              <SelectFilter
                label="City"
                value={draft.city}
                onChange={(v) => setDraft((d) => ({ ...d, city: v }))}
                options={cityOptions}
                disabled={loading}
              />
              <SelectFilter
                label="Zone"
                value={draft.zone}
                onChange={(v) => setDraft((d) => ({ ...d, zone: v }))}
                options={zoneOptions}
                disabled={loading}
              />

              <div className="grid grid-cols-2 gap-3">
                <NumberField
                  label="Min price"
                  value={draft.minPrice}
                  onChange={(v) => setDraft((d) => ({ ...d, minPrice: v }))}
                  placeholder="BDT"
                  disabled={loading}
                />
                <NumberField
                  label="Max price"
                  value={draft.maxPrice}
                  onChange={(v) => setDraft((d) => ({ ...d, maxPrice: v }))}
                  placeholder="BDT"
                  disabled={loading}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <NumberField
                  label="Min area (sq ft)"
                  value={draft.minArea}
                  onChange={(v) => setDraft((d) => ({ ...d, minArea: v }))}
                  placeholder="Sq ft"
                  disabled={loading}
                />
                <NumberField
                  label="Max area (sq ft)"
                  value={draft.maxArea}
                  onChange={(v) => setDraft((d) => ({ ...d, maxArea: v }))}
                  placeholder="Sq ft"
                  disabled={loading}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <NumberField
                  label="Min beds"
                  value={draft.minBed}
                  onChange={(v) => setDraft((d) => ({ ...d, minBed: v }))}
                  disabled={loading}
                />
                <NumberField
                  label="Max beds"
                  value={draft.maxBed}
                  onChange={(v) => setDraft((d) => ({ ...d, maxBed: v }))}
                  disabled={loading}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <NumberField
                  label="Min baths"
                  value={draft.minBath}
                  onChange={(v) => setDraft((d) => ({ ...d, minBath: v }))}
                  disabled={loading}
                />
                <NumberField
                  label="Max baths"
                  value={draft.maxBath}
                  onChange={(v) => setDraft((d) => ({ ...d, maxBath: v }))}
                  disabled={loading}
                />
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Locality / address
                </span>
                <input
                  type="search"
                  value={draft.q}
                  onChange={(e) => setDraft((d) => ({ ...d, q: e.target.value }))}
                  placeholder="Search locality or address…"
                  disabled={loading}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500 disabled:opacity-50"
                />
              </label>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={applyFilters}
                  disabled={loading}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  Apply filters
                </button>
                <button
                  type="button"
                  onClick={clearFilters}
                  disabled={loading}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50"
                >
                  Clear
                </button>
              </div>
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-600">
              {loading ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-teal-600" aria-hidden />
                  Loading…
                </span>
              ) : error ? (
                <span className="text-red-600">{error}</span>
              ) : (
                <>
                  <span className="font-medium text-slate-900">{total.toLocaleString('en-BD')}</span> listings
                  {total > 0 && (
                    <>
                      {' '}
                      · Page {page} of {totalPages}
                    </>
                  )}
                </>
              )}
            </p>
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <span>Per page</span>
              <select
                value={searchParams.get('pageSize') || String(PAGE_SIZE_DEFAULT)}
                onChange={(e) => {
                  const next = new URLSearchParams(searchParams)
                  const ps = e.target.value
                  if (ps === String(PAGE_SIZE_DEFAULT)) next.delete('pageSize')
                  else next.set('pageSize', ps)
                  next.delete('page')
                  setSearchParams(next)
                }}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
              >
                {pageSizeOptions.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {loading && !result && (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-48 animate-pulse rounded-2xl border border-slate-100 bg-slate-100"
                />
              ))}
            </div>
          )}

          {!loading && !error && result?.items?.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/80 px-6 py-16 text-center text-slate-600">
              No properties match these filters. Try clearing some criteria or broadening price and area.
            </div>
          )}

          {result?.items?.length > 0 && (
            <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {result.items.map((row) => {
                const visual = getPropertyVisual(row.building_type)
                const Icon = visual.icon
                const isRent = String(row.purpose || '').toLowerCase() === 'rent'
                const locationParts = [row.zone, row.locality, row.city].filter(Boolean)
                const locationText = locationParts.join(' · ') || '—'
                return (
                  <li key={row.id}>
                    <Link
                      to={`/properties/${encodeURIComponent(row.id)}`}
                      className="group block h-full focus:outline-none"
                    >
                      <article
                        className={`relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-teal-300 hover:shadow-xl group-focus-visible:ring-2 group-focus-visible:ring-teal-500 ${visual.glow}`}
                      >
                        <div className={`relative h-40 overflow-hidden bg-gradient-to-br ${visual.gradient}`}>
                          <div
                            className="absolute inset-0 opacity-30"
                            style={{
                              backgroundImage:
                                'radial-gradient(circle at 25% 20%, rgba(255,255,255,0.55) 0, transparent 45%), radial-gradient(circle at 80% 80%, rgba(255,255,255,0.35) 0, transparent 40%)',
                            }}
                            aria-hidden
                          />
                          <div className="absolute left-4 top-4 flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide shadow-sm ${
                                isRent
                                  ? 'bg-white/95 text-violet-700'
                                  : 'bg-white/95 text-emerald-700'
                              }`}
                            >
                              <BadgeCheck size={12} aria-hidden />
                              {row.purpose || 'Listing'}
                            </span>
                            {row.building_nature ? (
                              <span className="inline-flex rounded-full bg-slate-900/40 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                                {row.building_nature}
                              </span>
                            ) : null}
                          </div>
                          <span className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white opacity-0 backdrop-blur-sm transition group-hover:opacity-100">
                            <ArrowUpRight size={16} aria-hidden />
                          </span>
                          <div className="absolute bottom-3 right-4 text-right text-white drop-shadow-sm">
                            <span className="block text-[11px] font-medium uppercase tracking-wider opacity-90">
                              {isRent ? 'Monthly rent' : 'Asking price'}
                            </span>
                            <span className="block text-lg font-bold leading-tight">{formatBdt(row.price)}</span>
                          </div>
                          <div className="absolute inset-0 flex items-center justify-center">
                            <Icon
                              size={68}
                              strokeWidth={1.4}
                              className="text-white/85 drop-shadow-md transition-transform duration-500 group-hover:scale-110"
                              aria-hidden
                            />
                          </div>
                        </div>
                        <div className="flex flex-1 flex-col p-5">
                          <h3 className="text-lg font-semibold text-slate-900 transition group-hover:text-teal-700">
                            {row.building_type || 'Property'}
                          </h3>
                          <p className="mt-1.5 flex items-start gap-1.5 text-sm text-slate-600">
                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden />
                            <span className="line-clamp-1">{locationText}</span>
                          </p>
                          <ul className="mt-4 flex flex-wrap gap-2 text-xs font-medium text-slate-700">
                            <li className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1">
                              <BedDouble size={13} className="text-slate-500" aria-hidden />
                              {formatNum(row.num_bed_rooms)} bd
                            </li>
                            <li className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1">
                              <Bath size={13} className="text-slate-500" aria-hidden />
                              {formatNum(row.num_bath_rooms)} ba
                            </li>
                            <li className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1">
                              <Ruler size={13} className="text-slate-500" aria-hidden />
                              {formatNum(row.area)}
                              {row.area != null && row.area !== '' ? ' sq ft' : ''}
                            </li>
                          </ul>
                          {row.property_overview ? (
                            <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-slate-600">
                              {row.property_overview}
                            </p>
                          ) : null}
                          <div className="mt-auto flex items-center justify-between pt-5 text-sm">
                            <span className="text-xs text-slate-400">ID · {row.id}</span>
                            <span className="inline-flex items-center gap-1 font-semibold text-teal-700 transition group-hover:gap-1.5">
                              View details
                              <ArrowUpRight size={14} aria-hidden />
                            </span>
                          </div>
                        </div>
                      </article>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}

          {result && totalPages > 1 && (
            <nav
              className="mt-10 flex flex-wrap items-center justify-center gap-2 border-t border-slate-100 pt-8"
              aria-label="Pagination"
            >
              <button
                type="button"
                onClick={() => setPage(page - 1)}
                disabled={page <= 1 || loading}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden />
                Previous
              </button>
              <span className="px-3 text-sm text-slate-600">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage(page + 1)}
                disabled={page >= totalPages || loading}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden />
              </button>
            </nav>
          )}
        </div>
      </div>
    </div>
  )
}
