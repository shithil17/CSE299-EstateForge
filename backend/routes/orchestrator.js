import { Router } from 'express'

const router = Router()

function normalizeWebhookResponse(payload) {
  if (payload && typeof payload === 'object') {
    if (typeof payload.output === 'string') return payload.output
    if (typeof payload.text === 'string') return payload.text
  }
  if (typeof payload === 'string') return payload
  return 'No response generated'
}

router.post('/chat', async (req, res) => {
  const expectedApiKey = process.env.CHATBOT_API_KEY?.trim()
  const providedApiKey = req.header('x-api-key') ?? req.header('authorization')?.replace(/^Bearer\s+/i, '')
  const shouldEnforceApiKey = Boolean(expectedApiKey && expectedApiKey !== 'change-me')

  if (shouldEnforceApiKey && providedApiKey !== expectedApiKey) {
    return res.status(401).json({ error: 'Unauthorized: provide a valid x-api-key or Bearer token' })
  }

  const webhookUrl = process.env.N8N_ORCHESTRATOR_WEBHOOK_URL
  if (!webhookUrl) {
    return res.status(500).json({ error: 'N8N_ORCHESTRATOR_WEBHOOK_URL is not configured' })
  }

  const message = req.body?.message ?? req.body?.chatInput ?? req.body?.text
  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'message is required' })
  }

  const headers = {
    'content-type': 'application/json',
  }

  if (process.env.N8N_ORCHESTRATOR_WEBHOOK_TOKEN) {
    headers.authorization = `Bearer ${process.env.N8N_ORCHESTRATOR_WEBHOOK_TOKEN}`
  }

  const controller = new AbortController()
  const timeoutMs = Number(process.env.N8N_ORCHESTRATOR_TIMEOUT_MS || 20000)
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        chatInput: message,
        source: 'chatbot',
        sessionId: req.body?.sessionId ?? null,
        metadata: req.body?.metadata ?? null,
      }),
      signal: controller.signal,
    })

    const rawText = await response.text()
    let payload = rawText
    try {
      payload = rawText ? JSON.parse(rawText) : {}
    } catch {
      // Keep plain text response if n8n does not return JSON.
    }

    if (!response.ok) {
      return res.status(response.status).json({
        error: 'n8n webhook call failed',
        details: payload,
      })
    }

    return res.json({
      output: normalizeWebhookResponse(payload),
      raw: payload,
    })
  } catch (error) {
    if (error.name === 'AbortError') {
      return res.status(504).json({ error: 'Timed out while waiting for n8n response' })
    }
    return res.status(502).json({ error: 'Failed to call n8n webhook', details: error.message })
  } finally {
    clearTimeout(timeoutId)
  }
})

export default router
