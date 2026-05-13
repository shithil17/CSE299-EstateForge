import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import session from 'express-session'
import dbRouter from './routes/db.js'
import orchestratorRouter from './routes/orchestrator.js'
import authRouter from './routes/auth.js'
import propertiesRouter from './routes/properties.js'
import scheduleRouter from './routes/schedule.js'

const app = express()
app.use(cors())
app.use(express.json())
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'estate-forge-dev-session-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    },
  }),
)

// API-only server: browsers hitting `/` should see a hint instead of Express's "Cannot GET /"
app.get('/', (_req, res) => {
  res.type('json').send({
    ok: true,
    message: 'Estate Forge backend — use /api routes',
    routes: ['/api/auth', '/api/db', '/api/orchestrator', '/api/properties', '/api/schedule'],
  })
})

app.use('/api/auth', authRouter)
app.use('/api/db', dbRouter)
app.use('/api/orchestrator', orchestratorRouter)
app.use('/api/properties', propertiesRouter)
app.use('/api/schedule', scheduleRouter)

app.listen(process.env.PORT || 3001, () => {
  console.log(`Backend running on port ${process.env.PORT || 3001}`)
})
