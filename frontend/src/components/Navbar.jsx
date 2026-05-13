import { useCallback, useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import toast from 'react-hot-toast'

const navClass = ({ isActive }) =>
  [
    'border-b-2 px-0.5 py-2 text-sm font-medium transition-colors',
    isActive
      ? 'border-slate-900 text-slate-900'
      : 'border-transparent text-slate-700 hover:text-teal-700',
  ].join(' ')

export default function Navbar() {
  const [user, setUser] = useState(null)

  const loadUserFromSession = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { credentials: 'include' })
      if (!res.ok) {
        setUser(null)
        return
      }
      const data = await res.json()
      setUser(data.user ?? null)
    } catch {
      setUser(null)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch('/api/auth/me', { credentials: 'include' })
        if (cancelled) return
        if (!res.ok) {
          setUser(null)
          return
        }
        const data = await res.json()
        if (cancelled) return
        setUser(data.user ?? null)
      } catch {
        if (!cancelled) setUser(null)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    function onAuthChanged() {
      void loadUserFromSession()
    }
    window.addEventListener('auth-changed', onAuthChanged)
    return () => window.removeEventListener('auth-changed', onAuthChanged)
  }, [loadUserFromSession])

  async function handleLogout() {
    try {
      const res = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      })
      if (!res.ok) {
        toast.error('Could not log out.')
        return
      }
      setUser(null)
      toast.success('Signed out.')
    } catch {
      toast.error('Network error.')
    }
  }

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
          <NavLink to="/cost-estimator" className={navClass}>
            Cost Estimator
          </NavLink>
          <NavLink to="/contact" className={navClass}>
            Contact
          </NavLink>
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-3">
          {user ? (
            <>
              <span
                className="hidden max-w-[12rem] truncate text-sm text-slate-600 sm:inline"
                title={[user.name, user.email, user.phone].filter(Boolean).join(' · ')}
              >
                {user.name?.trim() ? user.name : user.email}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink
                to="/login"
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:text-teal-700"
              >
                Sign in
              </NavLink>
              <NavLink
                to="/signup"
                className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Sign up
              </NavLink>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
