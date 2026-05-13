import { useState } from 'react'
import toast from 'react-hot-toast'
import { Calculator, Loader2, MapPin, Layers, Ruler } from 'lucide-react'

const UNIT_OPTIONS = [
  { value: 'Sqft', label: 'Square feet' },
  { value: 'Katha', label: 'Katha (×720 sqft)' },
  { value: 'Bigha', label: 'Bigha (×14,400 sqft)' },
]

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

export default function CostEstimator() {
  const [landSize, setLandSize] = useState('')
  const [unit, setUnit] = useState('Sqft')
  const [floors, setFloors] = useState('1')
  const [location, setLocation] = useState('')
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    const sizeNum = Number(landSize)
    const floorsNum = Number(floors)
    if (!Number.isFinite(sizeNum) || sizeNum <= 0) {
      toast.error('Enter a valid land size.')
      return
    }
    if (!Number.isFinite(floorsNum) || floorsNum < 1) {
      toast.error('Enter a valid number of floors.')
      return
    }
    if (!location.trim()) {
      toast.error('Enter a location.')
      return
    }
    if (!description.trim()) {
      toast.error('Add a short project description.')
      return
    }

    const webhookUrl = import.meta.env.VITE_N8N_COST_ESTIMATOR_WEBHOOK_URL
    if (!webhookUrl) {
      toast.error('Cost estimator webhook is not configured (VITE_N8N_COST_ESTIMATOR_WEBHOOK_URL).')
      return
    }

    setSubmitting(true)
    setResult(null)

    try {
      const usesTestWebhook = webhookUrl.includes('/webhook-test/')

      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          landSize: sizeNum,
          unit,
          floors: floorsNum,
          location: location.trim(),
          description: description.trim(),
        }),
      })

      const rawText = await response.text()
      let payload = rawText
      try {
        payload = rawText ? JSON.parse(rawText) : {}
      } catch {
        payload = { raw: rawText }
      }

      if (!response.ok) {
        const baseError =
          (payload && typeof payload === 'object' && (payload.message || payload.error)) ||
          `Request failed with ${response.status}`
        const extraHint =
          usesTestWebhook && response.status === 404
            ? ' Open n8n, click “Listen for test event” on the Webhook node, then try again.'
            : ''
        throw new Error(`${baseError}${extraHint}`)
      }

      setResult(payload)
      toast.success('Estimate ready.')
    } catch (error) {
      toast.error(error?.message || 'Could not run cost estimate.')
      setResult(null)
    } finally {
      setSubmitting(false)
    }
  }

  const estimate = result && typeof result === 'object' ? result.estimate : null

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-4xl font-bold tracking-tight text-slate-900">Cost Estimator</h1>
          <p className="mt-3 max-w-2xl text-slate-600">
            Send your site details to the n8n workflow; it pulls live rod and cement ads, runs quantity math, and
            returns a Bangladesh-market construction estimate (materials, labor context, total).
          </p>
        </div>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-slate-500">
                <Ruler className="h-3.5 w-3.5" aria-hidden />
                Land size
              </span>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                required
                value={landSize}
                onChange={(e) => setLandSize(e.target.value)}
                placeholder="e.g. 1200"
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium uppercase tracking-wide text-slate-500">Unit</span>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
              >
                {UNIT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-slate-500">
              <Layers className="h-3.5 w-3.5" aria-hidden />
              Floors
            </span>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              required
              value={floors}
              onChange={(e) => setFloors(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-slate-500">
              <MapPin className="h-3.5 w-3.5" aria-hidden />
              Location
            </span>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Uttara, Dhaka"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-500">Project description</span>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Briefly describe structure type, finishes, or constraints…"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow transition hover:bg-slate-800 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                Estimating…
              </>
            ) : (
              'Get estimate'
            )}
          </button>
        </form>

        <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-6">
          <h2 className="text-lg font-semibold text-slate-900">Result</h2>

          {!result && (
            <p className="mt-8 text-sm text-slate-500">Submit the form to see rod, cement, quantities, and total cost.</p>
          )}

          {result && estimate != null && typeof estimate === 'object' && (
            <dl className="mt-6 space-y-4 text-sm">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Total cost</dt>
                <dd className="mt-1 text-2xl font-bold text-teal-800">{formatBdt(estimate.totalCost)}</dd>
              </div>
              {estimate.notes && (
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Notes</dt>
                  <dd className="mt-1 text-slate-800">{estimate.notes}</dd>
                </div>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Rod</dt>
                  <dd className="mt-1 text-slate-800">
                    {estimate.rod?.brand ?? '—'} — {formatBdt(estimate.rod?.price)} / {estimate.rod?.unit ?? '—'}
                  </dd>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Cement</dt>
                  <dd className="mt-1 text-slate-800">
                    {estimate.cement?.brand ?? '—'} — {formatBdt(estimate.cement?.price)} / {estimate.cement?.unit ?? '—'}
                  </dd>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Brick price (est.)</dt>
                <dd className="mt-1 text-slate-800">{formatBdt(estimate.brickPrice)}</dd>
              </div>
              {estimate.quantities && (
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Quantities</dt>
                  <dd className="mt-2 grid gap-2 text-slate-800 sm:grid-cols-3">
                    <span>Bricks: {estimate.quantities.bricks ?? '—'}</span>
                    <span>Cement bags: {estimate.quantities.cementBags ?? '—'}</span>
                    <span>Rod (tons): {estimate.quantities.rodTons ?? '—'}</span>
                  </dd>
                </div>
              )}
            </dl>
          )}

          {result && estimate != null && typeof estimate !== 'object' && (
            <pre className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-800">
              {String(estimate)}
            </pre>
          )}

          {result && typeof result === 'object' && result.estimate === undefined && !result.raw && (
            <pre className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-800">
              {JSON.stringify(result, null, 2)}
            </pre>
          )}

          {result && typeof result === 'object' && result.raw && (
            <pre className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-800">
              {result.raw}
            </pre>
          )}
        </div>
      </div>
    </div>
  )
}
