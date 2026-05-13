import { createContext, useCallback, useContext, useEffect, useState } from 'react'

const AuthContext = createContext({
  user: null,
  loading: true,
  refresh: async () => null,
})

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const isUnauthorized = (status) => status === 401 || status === 403

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { credentials: 'include' })
      if (!res.ok) {
        if (isUnauthorized(res.status)) {
          setUser(null)
          return null
        }
        // Avoid false "logout" UI on temporary network/backend issues.
        return user
      }
      const data = await res.json()
      const next = data?.user ?? null
      setUser(next)
      return next
    } catch {
      return user
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch('/api/auth/me', { credentials: 'include' })
        if (cancelled) return
        if (!res.ok) {
          if (isUnauthorized(res.status)) setUser(null)
          return
        }
        const data = await res.json()
        if (cancelled) return
        setUser(data?.user ?? null)
      } catch {
        // Keep previous auth state if startup check fails transiently.
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    function onAuthChanged() {
      void refresh()
    }
    window.addEventListener('auth-changed', onAuthChanged)
    return () => window.removeEventListener('auth-changed', onAuthChanged)
  }, [refresh])

  return (
    <AuthContext.Provider value={{ user, loading, refresh }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
