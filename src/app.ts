import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { env } from './config/env'
import { errorHandler } from './middleware/errorHandler'
import routes from './routes/index'

const app = express()

// Security middleware
app.use(helmet())
app.use(cors({
  origin: env.FRONTEND_URL,
  credentials: true,
}))

// Body parsing
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    app: env.APP_NAME,
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
  })
})

// All API routes
app.use('/api/v1', routes)

// Global error handler (must be last)
app.use(errorHandler)

export default app