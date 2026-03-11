// import app from './app'
// import { env } from './config/env'
// import { connectRedis } from './config/redis'
// import prisma from './config/database'
// import logger from './utils/logger'
// import { createServer } from 'http'

// const httpServer = createServer(app)

// const startServer = async () => {
//   try {
//     // Connect to Redis
//     await connectRedis()
//     logger.info('✅ Redis connected')

//     // Test database connection
//     await prisma.$connect()
//     logger.info('✅ PostgreSQL connected')

//     // Start server
//     httpServer.listen(env.PORT, () => {
//       logger.info(`✅ Server running on port ${env.PORT}`)
//       logger.info(`🌍 Environment: ${env.NODE_ENV}`)
//       logger.info(`🔗 Health check: http://localhost:${env.PORT}/health`)
//     })

//   } catch (error) {
//     logger.error(`❌ Failed to start server: ${error}`)
//     process.exit(1)
//   }
// }

// // Graceful shutdown
// process.on('SIGTERM', async () => {
//   logger.info('SIGTERM received, shutting down...')
//   await prisma.$disconnect()
//   process.exit(0)
// })

// startServer()


import app from './app'
import { env } from './config/env'
import { connectRedis } from './config/redis'
import prisma from './config/database'
import logger from './utils/logger'
import { createServer } from 'http'
import { Server } from 'socket.io'
import { setupWebSocket } from './websocket/panicHandler'

const httpServer = createServer(app)

// Setup Socket.io
const io = new Server(httpServer, {
  cors: {
    origin: env.FRONTEND_URL,
    methods: ['GET', 'POST'],
    credentials: true,
  },
})

// Make io accessible in controllers via req.app.get('io')
app.set('io', io)

// Setup WebSocket handlers
setupWebSocket(io)

const startServer = async () => {
  try {
    await connectRedis()
    logger.info('✅ Redis connected')

    await prisma.$connect()
    logger.info('✅ PostgreSQL connected')

    httpServer.listen(env.PORT, () => {
      logger.info(`✅ Server running on port ${env.PORT}`)
      logger.info(`🌍 Environment: ${env.NODE_ENV}`)
      logger.info(`🔗 Health: http://localhost:${env.PORT}/health`)
      logger.info(`⚡ WebSocket ready`)
    })

  } catch (error) {
    logger.error(`❌ Failed to start server: ${error}`)
    process.exit(1)
  }
}

process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down...')
  await prisma.$disconnect()
  process.exit(0)
})

startServer()