import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  Check,
  ChevronDown,
  CircleDollarSign,
  FileText,
  Home as HomeIcon,
  MapPin,
  MessageSquare,
  Search,
  ShieldCheck,
  UserPlus,
} from 'lucide-react'
import heroVilla from '../assets/hero-villa.png'
import FloatingChatbot from '../components/FloatingChatbot'

const featured = [
  { title: 'Gulshan Avenue Residence', location: 'Gulshan, Dhaka', price: 'Tk 4.2 Cr', beds: 4, baths: 3 },
  { title: 'Lake View Duplex', location: 'Banani, Dhaka', price: 'Tk 3.1 Cr', beds: 3, baths: 2 },
  { title: 'Smart Verified Villa', location: 'Uttara, Dhaka', price: 'Tk 5.8 Cr', beds: 5, baths: 4 },
]

const ecosystemCards = [
  {
    icon: FileText,
    title: 'Property Description Generator',
    text: 'Turn rough notes into polished, market-ready copy tuned for Bangladeshi buyers.',
    tone: 'bg-violet-50',
    cta: 'Try it now >',
  },
  {
    icon: ShieldCheck,
    title: 'Smart Verify',
    text: 'Cross-check documents and signals so risky listings surface before they waste your time.',
    tone: 'bg-emerald-50',
  },
  {
    icon: MessageSquare,
    title: 'Inquiry Auto-Response',
    text: 'Keep leads warm with instant, context-aware replies while you focus on site visits.',
    tone: 'bg-sky-50',
  },
]

const steps = [
  {
    icon: UserPlus,
    title: '1. Register',
    text: "Create your profile and tell us what you're looking for-or selling.",
  },
  {
    icon: ShieldCheck,
    title: '2. AI Verifies',
    text: 'Our checks and models score trust signals on every active listing.',
  },
  {
    icon: MessageSquare,
    title: '3. Find & Contact',
    text: 'Shortlist favorites and reach owners or agents in a couple of taps.',
  },
]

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
  const typeMenuRef = useRef(null)
  const priceMenuRef = useRef(null)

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
              Discover verified properties across Bangladesh with listings checked by our AI protocol-so you spend
              less time doubting and more time closing.
            </p>
            <div className="flex flex-wrap gap-3.5">
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
              >
                Browse Properties
                <ArrowRight size={18} aria-hidden />
              </button>
              <button
                type="button"
                className="rounded-full bg-violet-300 px-6 py-3.5 text-sm font-semibold text-slate-900 transition hover:brightness-105"
              >
                List Your Property
              </button>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-3xl shadow-[0_18px_40px_rgba(15,23,42,0.12)]">
            <img src={heroVilla} alt="Modern luxury villa at sunset" className="h-full w-full object-cover" />
            <div className="absolute bottom-4 left-4 max-w-[260px] rounded-2xl bg-white p-4 shadow-xl">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white">
                  <BadgeCheck size={14} aria-hidden />
                </span>
                AI Verification
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                <span className="block h-full w-[78%] rounded-full bg-gradient-to-r from-teal-500 to-emerald-400" />
              </div>
              <p className="mt-2 text-xs text-slate-600">Listing confidence: High</p>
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
            <p className="text-slate-600">Handpicked properties verified by our AI protocol.</p>
          </div>
          <Link to="/properties" className="text-sm font-semibold text-slate-900 transition hover:text-teal-700">
            View All Properties -&gt;
          </Link>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {featured.map((item) => (
            <article key={item.title} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="h-40 bg-gradient-to-br from-sky-100 to-violet-100" />
              <div className="p-4 text-left">
                <h3 className="mb-1 text-base font-semibold text-slate-900">{item.title}</h3>
                <p className="mb-3 text-sm text-slate-500">{item.location}</p>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">{item.price}</span>
                  <span className="text-xs text-slate-600">
                    {item.beds} bd - {item.baths} ba
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-gradient-to-b from-amber-50 to-white px-4 py-16 sm:px-6">
        <h2 className="text-center text-3xl font-bold tracking-tight text-slate-900">Intelligent Ecosystem</h2>
        <p className="mx-auto mt-2 max-w-2xl text-center text-slate-600">
          AI-powered tools that help you list faster, verify deeper, and respond smarter.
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
              {card.cta ? (
                <button type="button" className="mt-4 text-sm font-semibold text-slate-900 hover:text-teal-700">
                  {card.cta}
                </button>
              ) : null}
            </article>
            )
          })}
        </div>
      </section>

      <section className="px-4 py-16 sm:px-6">
        <h2 className="text-center text-3xl font-bold tracking-tight text-slate-900">Streamlined for Everyone</h2>
        <p className="mx-auto mt-2 max-w-2xl text-center text-slate-600">
          One flow for buyers and sellers-from signup to first conversation.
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
              Ready to list your property or find your next investment?
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-200">
              Join thousands using Rems to move with clarity and speed.
            </p>
          </div>
          <div className="flex min-w-[200px] flex-col gap-3">
            <button
              type="button"
              className="rounded-full bg-teal-300 px-5 py-2.5 text-sm font-semibold text-slate-900 transition hover:brightness-105"
            >
              Get Started
            </button>
            <button
              type="button"
              className="rounded-full border border-white/80 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Contact Us
            </button>
          </div>
        </div>
      </section>

      <FloatingChatbot />
    </>
  )
}
