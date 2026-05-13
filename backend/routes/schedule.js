import { Router } from 'express'

const router = Router()

router.post('/', async (req, res) => {
  const webhookUrl = process.env.N8N_SCHEDULING_WEBHOOK_URL
  if (!webhookUrl) {
    return res.status(500).json({ error: 'N8N_SCHEDULING_WEBHOOK_URL is not configured' })
  }

  const { propertyId, name, phone, email, preferredDate, note, scheduleType } = req.body ?? {}

  if (!propertyId || !name || !phone || !email) {
    return res.status(400).json({ error: 'propertyId, name, phone, and email are required' })
  }

  const controller = new AbortController()
  const timeoutMs = Number(process.env.N8N_ORCHESTRATOR_TIMEOUT_MS || 20000)
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ propertyId, name, phone, email, preferredDate, note, scheduleType }),
      signal: controller.signal,
    })

    const rawText = await response.text()
    let payload
    try {
      payload = rawText ? JSON.parse(rawText) : {}
    } catch {
      payload = { raw: rawText }
    }

    if (!response.ok) {
      return res.status(response.status).json({ error: 'Scheduling service error', details: payload })
    }

    return res.json({ success: true, message: 'Your visit has been scheduled. We will be in touch shortly.' })
  } catch (error) {
    if (error.name === 'AbortError') {
      return res.status(504).json({ error: 'Scheduling request timed out' })
    }
    return res.status(502).json({ error: 'Failed to reach scheduling service', details: error.message })
  } finally {
    clearTimeout(timeoutId)
  }
})

export default router
