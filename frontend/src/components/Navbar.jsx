import { NavLink } from 'react-router-dom'

const navClass = ({ isActive }) =>
  [
    'border-b-2 px-0.5 py-2 text-sm font-medium transition-colors',
    isActive
      ? 'border-slate-900 text-slate-900'
      : 'border-transparent text-slate-700 hover:text-teal-700',
  ].join(' ')

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-5 px-4 py-3 sm:px-6">
        <NavLink to="/" className="text-2xl font-bold tracking-tight text-slate-900" end>
          Rems
        </NavLink>

        <nav className="hidden flex-1 items-center justify-center gap-5 lg:flex" aria-label="Primary">
          <NavLink to="/" className={navClass} end>
            Home
          </NavLink>
          <NavLink to="/properties" className={navClass}>
            Properties
          </NavLink>
          <NavLink to="/ai-tools" className={navClass}>
            AI Tools
          </NavLink>
          <NavLink to="/cost-estimator" className={navClass}>
            Cost Estimator
          </NavLink>
          <NavLink to="/contact" className={navClass}>
            Contact
          </NavLink>
        </nav>

        <div className="ml-auto flex items-center gap-3 lg:ml-0">
          <button type="button" className="px-2 py-2 text-sm font-medium text-slate-900 hover:text-teal-700">
            Login
          </button>
          <button
            type="button"
            className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
          >
            Settings
          </button>
        </div>
      </div>
    </header>
  )
}
