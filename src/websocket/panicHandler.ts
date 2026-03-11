import { Server, Socket } from 'socket.io'
import prisma from '../config/database'
import logger from '../utils/logger'

export const setupWebSocket = (io: Server) => {
  io.on('connection', (socket: Socket) => {
    logger.info(`Socket connected: ${socket.id}`)

    // User joins their estate room on connect
    socket.on('join_estate', (data: { estateId: string; userId: string }) => {
      socket.join(`estate_${data.estateId}`)
      logger.info(`User ${data.userId} joined estate room: ${data.estateId}`)
    })

    // Panic alert triggered
    socket.on('panic_alert', async (data: {
      residentId: string
      estateId: string
      latitude?: number
      longitude?: number
    }) => {
      try {
        logger.info(`🚨 Panic alert from resident: ${data.residentId}`)

        // Save alert to database
        const alert = await prisma.panicAlert.create({
          data: {
            residentId: data.residentId,
            estateId: data.estateId,
            latitude: data.latitude,
            longitude: data.longitude,
            status: 'ACTIVE',
            smsSent: false,
            pushSent: false,
          },
          include: {
            resident: {
              select: {
                firstName: true,
                lastName: true,
                phone: true,
                unitNumber: true,
                blockNumber: true,
              },
            },
          },
        })

        // Broadcast to ALL guards + CSO in same estate
        io.to(`estate_${data.estateId}`).emit('incoming_panic_alert', {
          alertId: alert.id,
          resident: {
            name: `${alert.resident.firstName} ${alert.resident.lastName}`,
            phone: alert.resident.phone,
            unit: alert.resident.unitNumber,
            block: alert.resident.blockNumber,
          },
          location: {
            latitude: data.latitude,
            longitude: data.longitude,
          },
          timestamp: alert.createdAt,
          status: alert.status,
        })

        logger.info(`✅ Panic alert broadcasted to estate: ${data.estateId}`)

        // Confirm back to resident that alert was sent
        socket.emit('panic_alert_confirmed', {
          alertId: alert.id,
          message: 'Alert sent to all security guards',
          timestamp: alert.createdAt,
        })

      } catch (error) {
        logger.error(`Panic alert error: ${error}`)
        socket.emit('panic_alert_error', {
          message: 'Failed to send alert. Please call security directly.',
        })
      }
    })

    // Guard acknowledges alert
    socket.on('acknowledge_alert', async (data: {
      alertId: string
      guardId: string
    }) => {
      try {
        const alert = await prisma.panicAlert.update({
          where: { id: data.alertId },
          data: { status: 'ACKNOWLEDGED' },
          include: {
            resident: {
              select: {
                firstName: true,
                lastName: true,
                unitNumber: true,
              },
            },
          },
        })

        // Notify everyone in estate that alert was acknowledged
        io.to(`estate_${alert.estateId}`).emit('alert_acknowledged', {
          alertId: alert.id,
          guardId: data.guardId,
          timestamp: new Date(),
        })

        // Notify resident their alert was acknowledged
        io.to(`estate_${alert.estateId}`).emit('alert_status_update', {
          alertId: alert.id,
          status: 'ACKNOWLEDGED',
          message: 'A security guard has acknowledged your alert and is responding',
        })

      } catch (error) {
        logger.error(`Acknowledge alert error: ${error}`)
      }
    })

    // Guard resolves alert
    socket.on('resolve_alert', async (data: {
      alertId: string
      guardId: string
      note?: string
    }) => {
      try {
        const alert = await prisma.panicAlert.update({
          where: { id: data.alertId },
          data: {
            status: 'RESOLVED',
            resolvedBy: data.guardId,
            resolvedAt: new Date(),
            note: data.note,
          },
        })

        io.to(`estate_${alert.estateId}`).emit('alert_resolved', {
          alertId: alert.id,
          guardId: data.guardId,
          note: data.note,
          timestamp: new Date(),
        })

      } catch (error) {
        logger.error(`Resolve alert error: ${error}`)
      }
    })

    // Mark as false alarm
    socket.on('false_alarm', async (data: {
      alertId: string
      guardId: string
    }) => {
      try {
        const alert = await prisma.panicAlert.update({
          where: { id: data.alertId },
          data: {
            status: 'FALSE_ALARM',
            resolvedBy: data.guardId,
            resolvedAt: new Date(),
          },
        })

        io.to(`estate_${alert.estateId}`).emit('alert_false_alarm', {
          alertId: alert.id,
          timestamp: new Date(),
        })

      } catch (error) {
        logger.error(`False alarm error: ${error}`)
      }
    })

    socket.on('disconnect', () => {
      logger.info(`Socket disconnected: ${socket.id}`)
    })
  })
}