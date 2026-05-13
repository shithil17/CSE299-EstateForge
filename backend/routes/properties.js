import { Router } from 'express'
import { getConnection } from '../db/connection.js'

const router = Router()

const DEFAULT_PAGE_SIZE = 24
const MAX_PAGE_SIZE = 100

function parsePositiveInt(value, fallback) {
  const n = parseInt(String(value ?? ''), 10)
  return Number.isFinite(n) && n > 0 ? n : fallback
}

function parseOptionalNumber(value) {
  if (value === undefined || value === null || value === '') return null
  const n = parseFloat(String(value))
  return Number.isFinite(n) ? n : null
}

router.get('/', async (req, res) => {
  const page = parsePositiveInt(req.query.page, 1)
  let pageSize = parsePositiveInt(req.query.pageSize, DEFAULT_PAGE_SIZE)
  if (pageSize > MAX_PAGE_SIZE) pageSize = MAX_PAGE_SIZE

  const conditions = []
  const params = []

  if (req.query.purpose) {
    conditions.push('purpose = ?')
    params.push(String(req.query.purpose))
  }
  if (req.query.building_nature) {
    conditions.push('building_nature = ?')
    params.push(String(req.query.building_nature))
  }
  if (req.query.building_type) {
    conditions.push('building_type = ?')
    params.push(String(req.query.building_type))
  }
  if (req.query.division) {
    conditions.push('division = ?')
    params.push(String(req.query.division))
  }
  if (req.query.city) {
    conditions.push('city = ?')
    params.push(String(req.query.city))
  }
  if (req.query.zone) {
    conditions.push('zone = ?')
    params.push(String(req.query.zone))
  }

  const minPrice = parseOptionalNumber(req.query.minPrice)
  if (minPrice !== null) {
    conditions.push('CAST(price AS DECIMAL(20,2)) >= ?')
    params.push(minPrice)
  }
  const maxPrice = parseOptionalNumber(req.query.maxPrice)
  if (maxPrice !== null) {
    conditions.push('CAST(price AS DECIMAL(20,2)) <= ?')
    params.push(maxPrice)
  }

  const minArea = parseOptionalNumber(req.query.minArea)
  if (minArea !== null) {
    conditions.push('CAST(area AS DECIMAL(20,2)) >= ?')
    params.push(minArea)
  }
  const maxArea = parseOptionalNumber(req.query.maxArea)
  if (maxArea !== null) {
    conditions.push('CAST(area AS DECIMAL(20,2)) <= ?')
    params.push(maxArea)
  }

  const minBed = parseOptionalNumber(req.query.minBed)
  if (minBed !== null) {
    conditions.push('CAST(num_bed_rooms AS DECIMAL(10,2)) >= ?')
    params.push(minBed)
  }
  const maxBed = parseOptionalNumber(req.query.maxBed)
  if (maxBed !== null) {
    conditions.push('CAST(num_bed_rooms AS DECIMAL(10,2)) <= ?')
    params.push(maxBed)
  }

  const minBath = parseOptionalNumber(req.query.minBath)
  if (minBath !== null) {
    conditions.push('CAST(num_bath_rooms AS DECIMAL(10,2)) >= ?')
    params.push(minBath)
  }
  const maxBath = parseOptionalNumber(req.query.maxBath)
  if (maxBath !== null) {
    conditions.push('CAST(num_bath_rooms AS DECIMAL(10,2)) <= ?')
    params.push(maxBath)
  }

  const q = req.query.q != null ? String(req.query.q).trim() : ''
  if (q) {
    const like = `%${q.toLowerCase()}%`
    conditions.push('(LOWER(locality) LIKE ? OR LOWER(address) LIKE ?)')
    params.push(like, like)
  }

  const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''

  const countSql = `SELECT COUNT(*) AS total FROM properties ${whereSql}`
  const listSql = `
    SELECT
      id,
      purpose,
      building_type,
      building_nature,
      division,
      city,
      zone,
      locality,
      price,
      area,
      num_bed_rooms,
      num_bath_rooms,
      property_overview
    FROM properties
    ${whereSql}
    ORDER BY id ASC
    LIMIT ? OFFSET ?
  `

  const offset = (page - 1) * pageSize

  let conn
  try {
    conn = await getConnection()
    const [countRows] = await conn.execute(countSql, params)
    const total = Number(countRows[0]?.total ?? 0)
    const [items] = await conn.execute(listSql, [...params, pageSize, offset])

    const totalPages = Math.max(1, Math.ceil(total / pageSize))

    res.json({
      items,
      total,
      page,
      pageSize,
      totalPages,
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  } finally {
    if (conn) {
      try {
        await conn.end()
      } catch {
        /* ignore close errors */
      }
    }
  }
})

/** Random sample rows (same shape as list endpoint) for home page spotlights. */
router.get('/random', async (req, res) => {
  let limit = parsePositiveInt(req.query.limit, 3)
  if (limit > 10) limit = 10

  const sql = `
    SELECT
      id,
      purpose,
      building_type,
      building_nature,
      division,
      city,
      zone,
      locality,
      price,
      area,
      num_bed_rooms,
      num_bath_rooms,
      property_overview
    FROM properties
    ORDER BY RAND()
    LIMIT ?
  `

  let conn
  try {
    conn = await getConnection()
    const [items] = await conn.execute(sql, [limit])
    res.json({ items })
  } catch (err) {
    res.status(500).json({ error: err.message })
  } finally {
    if (conn) {
      try {
        await conn.end()
      } catch {
        /* ignore close errors */
      }
    }
  }
})

router.get('/:id', async (req, res) => {
  const id = String(req.params.id ?? '').trim()
  if (!id) {
    return res.status(400).json({ error: 'Property id is required.' })
  }

  const detailSql = `
    SELECT
      id,
      purpose,
      building_nature,
      building_type,
      division,
      city,
      zone,
      locality,
      address,
      price,
      area,
      num_bed_rooms,
      num_bath_rooms,
      relaxation_amenity_count,
      security_amenity_count,
      maintenance_or_cleaning_amenity_count,
      social_amenity_count,
      expendable_amenity_count,
      service_staff_amenity_count,
      unclassify_amenity_count,
      property_description,
      property_overview
    FROM properties
    WHERE id = ?
    LIMIT 1
  `

  let conn
  try {
    conn = await getConnection()
    const [rows] = await conn.execute(detailSql, [id])

    if (!rows.length) {
      return res.status(404).json({ error: 'Property not found.' })
    }
    res.json({ item: rows[0] })
  } catch (err) {
    res.status(500).json({ error: err.message })
  } finally {
    if (conn) {
      try {
        await conn.end()
      } catch {
        /* ignore close errors */
      }
    }
  }
})

export default router
