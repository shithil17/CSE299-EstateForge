import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bath,
  BedDouble,
  Check,
  ChevronDown,
  CircleDollarSign,
  Home as HomeIcon,
  MapPin,
  MessageSquare,
  Ruler,
  Search,
  ShieldCheck,
  UserPlus,
} from 'lucide-react'
import heroVilla from '../assets/hero-villa.png'
import { getPropertyVisual } from '../data/propertyVisuals.js'

const ecosystemCards = [
  {
    icon: ShieldCheck,
    title: 'Listing quality validation',
    text: 'In Estate AI Assistant, use @validate so the Listing Quality Validator workflow can review a listing’s price and details against the record.',
    tone: 'bg-emerald-50',
  },
  {
    icon: MessageSquare,
    title: 'Listing inquiries',
    text: 'Use @inquiry with a property id (for example bproperty-XXXXX) to run the Listing Inquiry Handler and get answers grounded in that listing.',
    tone: 'bg-sky-50',
  },
  {
    icon: Search,
    title: 'Smart property search',
    text: 'Use @search with natural language—area, budget, beds, and more—to run the Smart Search workflow and surface matching listings.',
    tone: 'bg-violet-50',
  },
]

const steps = [
  {
    icon: UserPlus,
    title: '1. Create an account',
    text: 'Sign up so you can use the floating Estate AI Assistant and keep track of favorites as you browse.',
  },
  {
    icon: MessageSquare,
    title: '2. Use the AI assistant',
    text: 'Open the chat and type `@validate`, `@inquiry`, or `@search`—the orchestrator routes each command to the right n8n sub-workflow.',
  },
  {
    icon: Search,
    title: '3. Browse live listings',
    text: 'Explore the full catalog on the properties page—filters, pagination, and detail pages backed by MySQL.',
  },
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

function formatNum(value) {
  if (value === null || value === undefined || value === '') return '—'
  const n = Number(value)
  if (!Number.isFinite(n)) return String(value)
  return Number.isInteger(n) ? String(n) : n.toFixed(n % 1 === 0 ? 0 : 1)
}

const buildingTypeOptions = [
  'All Types',
  'Apartment',
  'Shop',
  'Floor',
  'Office',
  'Building',
  'Residential Plot',
  'Duplex',
  'Commercial Plot',
  'Warehouse',
  'Factory',
  'House',
  'Others',
]

const priceOptions = [
  'Any Price',
  'Under Tk 50 Lakh',
  'Tk 50 Lakh - Tk 1 Cr',
  'Tk 1 Cr - Tk 2 Cr',
  'Tk 2 Cr - Tk 5 Cr',
  'Above Tk 5 Cr',
]

export default function Home() {
  const [selectedType, setSelectedType] = useState('All Types')
  const [selectedPrice, setSelectedPrice] = useState('Any Price')
  const [openMenu, setOpenMenu] = useState(null)
  const [featuredItems, setFeaturedItems] = useState([])
  const [featuredLoading, setFeaturedLoading] = useState(true)
  const [featuredError, setFeaturedError] = useState('')
  const typeMenuRef = useRef(null)
  const priceMenuRef = useRef(null)

  useEffect(() => {
    let cancelled = false
    async function loadFeatured() {
      setFeaturedLoading(true)
      setFeaturedError('')
      try {
        const res = await fetch('/api/properties/random?limit=3')
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.error || 'Could not load listings.')
        if (!cancelled) setFeaturedItems(Array.isArray(data.items) ? data.items : [])
      } catch (e) {
        if (!cancelled) setFeaturedError(e.message || 'Could not load listings.')
      } finally {
        if (!cancelled) setFeaturedLoading(false)
      }
    }
    loadFeatured()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    function handleClickOutside(event) {
      if (
        typeMenuRef.current &&
        !typeMenuRef.current.contains(event.target) &&
        priceMenuRef.current &&
        !priceMenuRef.current.contains(event.target)
      ) {
        setOpenMenu(null)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const toggleMenu = (menuName) => {
    setOpenMenu((current) => (current === menuName ? null : menuName))
  }

  const selectType = (value) => {
    setSelectedType(value)
    setOpenMenu(null)
  }

  const selectPrice = (value) => {
    setSelectedPrice(value)
    setOpenMenu(null)
  }

  return (
    <>
      <section className="mx-auto w-full max-w-6xl px-4 pb-12 pt-10 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <span className="mb-4 inline-flex rounded-full bg-teal-600 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.15em] text-white">
              Next-gen real estate
            </span>
            <h1 className="mb-4 text-4xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl">
              Your Complete Real Estate Hub <span className="text-teal-700">Powered by AI</span>
            </h1>
            <p className="mb-8 max-w-xl text-[1.02rem] text-slate-600">
              Search live Bangladesh listings in MySQL, then lean on n8n-backed tools—the Estate AI Assistant
              (@validate, @inquiry, @search) and the{' '}
              <Link to="/cost-estimator" className="font-semibold text-teal-700 underline-offset-2 hover:underline">
                cost estimator
              </Link>
              —when you need AI help.
            </p>
            <div className="flex flex-wrap gap-3.5">
              <Link
                to="/properties"
                className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
              >
                Browse Properties
                <ArrowRight size={18} aria-hidden />
              </Link>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-3xl shadow-[0_18px_40px_rgba(15,23,42,0.12)]">
            <img src={heroVilla} alt="Modern luxury villa at sunset" className="h-full w-full object-cover" />
            <div className="absolute bottom-4 left-4 max-w-[260px] rounded-2xl bg-white p-4 shadow-xl">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white">
                  <BadgeCheck size={14} aria-hidden />
                </span>
                AI assistant
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                <span className="block h-full w-[78%] rounded-full bg-gradient-to-r from-teal-500 to-emerald-400" />
              </div>
              <p className="mt-2 text-xs text-slate-600">Validate, inquire, or search via chat</p>
            </div>
          </div>
        </div>

        <div className="mt-9 flex flex-col gap-2 rounded-[2rem] border border-slate-200 bg-white p-3 shadow-[0_12px_30px_rgba(15,23,42,0.08)] md:flex-row md:items-center md:gap-0">
          <label className="flex min-w-0 flex-1 items-center gap-2 px-3 py-2">
            <MapPin size={16} className="text-slate-500" aria-hidden />
            <input
              type="search"
              placeholder="Search properties, companies..."
              className="w-full min-w-0 border-0 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
            />
          </label>
          <div className="mx-1 hidden h-7 w-px bg-slate-200 md:block" />
          <div className="relative" ref={typeMenuRef}>
            <button
              type="button"
              className="flex items-center gap-2 px-3 py-2 text-sm text-slate-800"
              aria-haspopup="listbox"
              aria-expanded={openMenu === 'type'}
              onClick={() => toggleMenu('type')}
            >
              <HomeIcon size={15} className="text-slate-500" aria-hidden />
              <span>{selectedType}</span>
              <ChevronDown size={14} className="text-slate-500" aria-hidden />
            </button>
            {openMenu === 'type' ? (
              <ul
                role="listbox"
                className="absolute left-0 top-full z-20 mt-1 max-h-64 w-56 overflow-auto rounded-xl border border-slate-200 bg-white p-1 shadow-lg"
              >
                {buildingTypeOptions.map((option) => (
                  <li key={option}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100"
                      onClick={() => selectType(option)}
                    >
                      <span>{option}</span>
                      {selectedType === option ? <Check size={14} className="text-teal-700" aria-hidden /> : null}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <div className="mx-1 hidden h-7 w-px bg-slate-200 md:block" />
          <div className="relative" ref={priceMenuRef}>
            <button
              type="button"
              className="flex items-center gap-2 px-3 py-2 text-sm text-slate-800"
              aria-haspopup="listbox"
              aria-expanded={openMenu === 'price'}
              onClick={() => toggleMenu('price')}
            >
              <CircleDollarSign size={15} className="text-slate-500" aria-hidden />
              <span>{selectedPrice}</span>
              <ChevronDown size={14} className="text-slate-500" aria-hidden />
            </button>
            {openMenu === 'price' ? (
              <ul
                role="listbox"
                className="absolute left-0 top-full z-20 mt-1 max-h-64 w-56 overflow-auto rounded-xl border border-slate-200 bg-white p-1 shadow-lg"
              >
                {priceOptions.map((option) => (
                  <li key={option}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100"
                      onClick={() => selectPrice(option)}
                    >
                      <span>{option}</span>
                      {selectedPrice === option ? <Check size={14} className="text-teal-700" aria-hidden /> : null}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <button
            type="button"
            className="ml-auto inline-flex h-11 w-11 items-center justify-center rounded-full bg-slate-900 text-white transition hover:bg-slate-800"
            aria-label="Search"
          >
            <Search size={18} aria-hidden />
          </button>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="mb-2 text-3xl font-bold tracking-tight text-slate-900">Featured Listings</h2>
            <p className="text-slate-600">Three random properties from our database—open any card for the full listing.</p>
          </div>
          <Link to="/properties" className="text-sm font-semibold text-slate-900 transition hover:text-teal-700">
            View All Properties -&gt;
          </Link>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {featuredLoading ? (
            <>
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="h-64 animate-pulse rounded-2xl border border-slate-100 bg-slate-100"
                />
              ))}
            </>
          ) : null}
          {!featuredLoading && featuredError ? (
            <div className="col-span-full rounded-2xl border border-dashed border-amber-200 bg-amber-50/80 px-6 py-10 text-center text-sm text-amber-900">
              {featuredError}
            </div>
          ) : null}
          {!featuredLoading && !featuredError && featuredItems.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-dashed border-slate-200 bg-slate-50/80 px-6 py-10 text-center text-slate-600">
              No listings in the database yet.{' '}
              <Link to="/properties" className="font-semibold text-teal-700 hover:underline">
                Open the properties page
              </Link>{' '}
              when data is available.
            </div>
          ) : null}
          {!featuredLoading && !featuredError
            ? featuredItems.map((row) => {
                const visual = getPropertyVisual(row.building_type)
                const Icon = visual.icon
                const isRent = String(row.purpose || '').toLowerCase() === 'rent'
                const locationParts = [row.zone, row.locality, row.city].filter(Boolean)
                const locationText = locationParts.join(' · ') || '—'
                return (
                  <Link
                    key={row.id}
                    to={`/properties/${encodeURIComponent(row.id)}`}
                    className="group block h-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
                  >
                    <article className="flex h-full flex-col text-left">
                      <div className={`relative h-40 overflow-hidden bg-gradient-to-br ${visual.gradient}`}>
                        <div
                          className="absolute inset-0 opacity-30"
                          style={{
                            backgroundImage:
                              'radial-gradient(circle at 25% 20%, rgba(255,255,255,0.55) 0, transparent 45%), radial-gradient(circle at 80% 80%, rgba(255,255,255,0.35) 0, transparent 40%)',
                          }}
                          aria-hidden
                        />
                        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide shadow-sm ${
                              isRent ? 'bg-white/95 text-violet-700' : 'bg-white/95 text-emerald-700'
                            }`}
                          >
                            <BadgeCheck size={11} aria-hidden />
                            {row.purpose || 'Listing'}
                          </span>
                        </div>
                        <span className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white opacity-0 backdrop-blur-sm transition group-hover:opacity-100">
                          <ArrowUpRight size={14} aria-hidden />
                        </span>
                        <div className="absolute bottom-2 right-3 text-right text-white drop-shadow-sm">
                          <span className="block text-[10px] font-medium uppercase tracking-wider opacity-90">
                            {isRent ? 'Monthly rent' : 'Asking price'}
                          </span>
                          <span className="block text-base font-bold leading-tight">{formatBdt(row.price)}</span>
                        </div>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <Icon
                            size={56}
                            strokeWidth={1.4}
                            className="text-white/85 drop-shadow-md transition-transform duration-500 group-hover:scale-110"
                            aria-hidden
                          />
                        </div>
                      </div>
                      <div className="flex flex-1 flex-col p-4">
                        <h3 className="text-base font-semibold text-slate-900 transition group-hover:text-teal-700">
                          {row.building_type || 'Property'}
                        </h3>
                        <p className="mt-1 flex items-start gap-1 text-sm text-slate-600">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" aria-hidden />
                          <span className="line-clamp-2">{locationText}</span>
                        </p>
                        <ul className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-medium text-slate-700">
                          <li className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5">
                            <BedDouble size={11} className="text-slate-500" aria-hidden />
                            {formatNum(row.num_bed_rooms)} bd
                          </li>
                          <li className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5">
                            <Bath size={11} className="text-slate-500" aria-hidden />
                            {formatNum(row.num_bath_rooms)} ba
                          </li>
                          <li className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5">
                            <Ruler size={11} className="text-slate-500" aria-hidden />
                            {formatNum(row.area)}
                            {row.area != null && row.area !== '' ? ' sq ft' : ''}
                          </li>
                        </ul>
                      </div>
                    </article>
                  </Link>
                )
              })
            : null}
        </div>
      </section>

      <section className="bg-gradient-to-b from-amber-50 to-white px-4 py-16 sm:px-6">
        <h2 className="text-center text-3xl font-bold tracking-tight text-slate-900">Intelligent Ecosystem</h2>
        <p className="mx-auto mt-2 max-w-2xl text-center text-slate-600">
          The AI Real Estate Orchestrator routes your chat to the right n8n workflow. There is also a separate{' '}
          <Link to="/cost-estimator" className="font-semibold text-teal-800 underline-offset-2 hover:underline">
            cost update estimate
          </Link>{' '}
          tool for price scenarios.
        </p>
        <div className="mx-auto mt-9 grid w-full max-w-6xl gap-5 md:grid-cols-3">
          {ecosystemCards.map((card) => {
            const Icon = card.icon
            return (
            <article key={card.title} className={`rounded-2xl border border-slate-200 p-6 shadow-sm ${card.tone}`}>
              <div className="text-slate-700">
                <Icon size={20} aria-hidden />
              </div>
              <h3 className="mt-3 text-lg font-semibold text-slate-900">{card.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{card.text}</p>
            </article>
            )
          })}
        </div>
      </section>

      <section className="px-4 py-16 sm:px-6">
        <h2 className="text-center text-3xl font-bold tracking-tight text-slate-900">Streamlined for Everyone</h2>
        <p className="mx-auto mt-2 max-w-2xl text-center text-slate-600">
          From account creation to the floating assistant and the searchable catalog.
        </p>
        <div className="mx-auto mt-9 grid w-full max-w-6xl gap-5 md:grid-cols-3">
          {steps.map((step) => {
            const Icon = step.icon
            return (
            <article key={step.title} className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-lg">
              <div className="flex justify-center text-slate-700">
                <Icon size={24} aria-hidden />
              </div>
              <span className="mt-3 block font-bold text-slate-900">{step.title}</span>
              <p className="mt-2 text-sm text-slate-600">{step.text}</p>
            </article>
            )
          })}
        </div>
      </section>

      <section className="mx-auto mb-12 w-full max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-8 rounded-3xl bg-slate-900 px-7 py-9 text-white shadow-xl sm:px-10">
          <div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Ready to explore properties or try the AI assistant?
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-200">
              Browse every listing on the properties page, or sign in and open the chat for @validate, @inquiry, and
              @search.
            </p>
          </div>
          <div className="flex min-w-[200px] flex-col gap-3">
            <Link
              to="/properties"
              className="inline-flex items-center justify-center rounded-full bg-teal-300 px-5 py-2.5 text-center text-sm font-semibold text-slate-900 transition hover:brightness-105"
            >
              Browse properties
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center justify-center rounded-full border border-white/80 px-5 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Contact us
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
