import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import dbRouter from './routes/db.js'

const app = express()
app.use(cors())
app.use(express.json())
app.use('/api/db', dbRouter)

app.listen(process.env.PORT || 3001, () => {
  console.log(`Backend running on port ${process.env.PORT || 3001}`)
})
