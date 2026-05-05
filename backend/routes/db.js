import { Router } from 'express'
import mysql from 'mysql2/promise'

const router = Router()

function getConnection() {
  return mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT ? Number(process.env.DB_PORT) : undefined,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
  })
}

router.get('/', async (req, res) => {
  const { query } = req.query
  if (!query) return res.status(400).json({ error: 'No query provided' })

  try {
    const conn = await getConnection()
    const [rows] = await conn.execute(query)
    await conn.end()
    res.json(rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.post('/', async (req, res) => {
  const { query, params = [] } = req.body
  if (!query) return res.status(400).json({ error: 'No query provided' })

  try {
    const conn = await getConnection()
    const [result] = await conn.execute(query, params)
    await conn.end()
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router
