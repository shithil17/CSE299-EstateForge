import { Router } from 'express'
import { getConnection } from '../db/connection.js'

const router = Router()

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
