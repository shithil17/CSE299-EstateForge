import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { getConnection } from '../db/connection.js'

const router = Router()

const BCRYPT_ROUNDS = 10
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^[\d\s\-+()]{7,32}$/

function normalizeEmail(email) {
  return String(email ?? '').trim().toLowerCase()
}

function normalizeName(name) {
  return String(name ?? '').trim()
}

function normalizePhone(phone) {
  return String(phone ?? '').trim()
}

function validateLogin(email, password) {
  if (!email || !password) {
    return 'Email and password are required.'
  }
  if (!EMAIL_RE.test(email)) {
    return 'Enter a valid email address.'
  }
  if (password.length < 8) {
    return 'Password must be at least 8 characters.'
  }
  return null
}

function validateRegister(name, phone, email, password) {
  const loginErr = validateLogin(email, password)
  if (loginErr) return loginErr

  if (!normalizeName(name)) {
    return 'Name is required.'
  }
  if (normalizeName(name).length > 255) {
    return 'Name is too long.'
  }

  const p = normalizePhone(phone)
  if (!p) {
    return 'Phone number is required.'
  }
  if (!PHONE_RE.test(p)) {
    return 'Enter a valid phone number (7–32 digits and common separators).'
  }

  return null
}

router.post('/register', async (req, res) => {
  const name = normalizeName(req.body?.name)
  const phone = normalizePhone(req.body?.phone)
  const email = normalizeEmail(req.body?.email)
  const password = req.body?.password
  const msg = validateRegister(name, phone, email, password)
  if (msg) return res.status(400).json({ error: msg })

  let conn
  try {
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
    conn = await getConnection()
    const [result] = await conn.execute(
      'INSERT INTO users (name, phone, email, password_hash) VALUES (?, ?, ?, ?)',
      [name, phone, email, passwordHash],
    )
    const id = Number(result.insertId)
    req.session.userId = id
    req.session.userEmail = email
    req.session.userName = name
    req.session.userPhone = phone
    return res.status(201).json({ user: { id, name, phone, email } })
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'An account with this email already exists.' })
    }
    return res.status(500).json({ error: err.message })
  } finally {
    if (conn) await conn.end()
  }
})

router.post('/login', async (req, res) => {
  const email = normalizeEmail(req.body?.email)
  const password = req.body?.password
  const msg = validateLogin(email, password)
  if (msg) return res.status(400).json({ error: msg })

  let conn
  try {
    conn = await getConnection()
    const [rows] = await conn.execute(
      'SELECT id, name, phone, email, password_hash FROM users WHERE email = ? LIMIT 1',
      [email],
    )
    const user = rows[0]
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' })
    }
    const ok = await bcrypt.compare(password, user.password_hash)
    if (!ok) {
      return res.status(401).json({ error: 'Invalid email or password.' })
    }
    req.session.userId = user.id
    req.session.userEmail = user.email
    req.session.userName = user.name
    req.session.userPhone = user.phone
    return res.json({
      user: { id: user.id, name: user.name, phone: user.phone, email: user.email },
    })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  } finally {
    if (conn) await conn.end()
  }
})

router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) return res.status(500).json({ error: 'Failed to log out.' })
    res.clearCookie('connect.sid', { path: '/' })
    res.json({ ok: true })
  })
})

router.get('/me', async (req, res) => {
  const userId = req.session.userId
  if (!userId) {
    return res.status(401).json({ error: 'Not authenticated.' })
  }

  let conn
  try {
    conn = await getConnection()
    const [rows] = await conn.execute(
      'SELECT id, name, phone, email FROM users WHERE id = ? LIMIT 1',
      [userId],
    )
    const row = rows[0]
    if (!row) {
      req.session.destroy(() => {})
      return res.status(401).json({ error: 'Not authenticated.' })
    }
    req.session.userEmail = row.email
    req.session.userName = row.name
    req.session.userPhone = row.phone
    res.json({
      user: {
        id: row.id,
        name: row.name,
        phone: row.phone,
        email: row.email,
      },
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  } finally {
    if (conn) await conn.end()
  }
})

export default router
