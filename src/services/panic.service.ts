import prisma from '../config/database'
import { AppError } from '../middleware/errorHandler'

// Trigger panic via REST (offline fallback)
export const triggerPanicService = async (
  residentId: string,
  estateId: string,
  latitude?: number,
  longitude?: number
) => {
  const alert = await prisma.panicAlert.create({
    data: {
      residentId,
      estateId,
      latitude,
      longitude,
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

  return alert
}

// List active alerts (for guards/CSO)
export const listAlertsService = async (estateId: string) => {
  return await prisma.panicAlert.findMany({
    where: { estateId },
    orderBy: { createdAt: 'desc' },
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
}

// Acknowledge alert
export const acknowledgeAlertService = async (
  alertId: string,
  guardId: string,
  estateId: string
) => {
  const alert = await prisma.panicAlert.findUnique({ where: { id: alertId } })
  if (!alert) throw new AppError('Alert not found', 404)
  if (alert.estateId !== estateId) throw new AppError('Alert not from this estate', 403)
  if (alert.status !== 'ACTIVE') throw new AppError('Alert is not active', 400)

  return await prisma.panicAlert.update({
    where: { id: alertId },
    data: { status: 'ACKNOWLEDGED' },
  })
}

// Resolve alert
export const resolveAlertService = async (
  alertId: string,
  guardId: string,
  estateId: string,
  note?: string
) => {
  const alert = await prisma.panicAlert.findUnique({ where: { id: alertId } })
  if (!alert) throw new AppError('Alert not found', 404)
  if (alert.estateId !== estateId) throw new AppError('Alert not from this estate', 403)

  return await prisma.panicAlert.update({
    where: { id: alertId },
    data: {
      status: 'RESOLVED',
      resolvedBy: guardId,
      resolvedAt: new Date(),
      note,
    },
  })
}

// False alarm
export const falseAlarmService = async (
  alertId: string,
  guardId: string,
  estateId: string
) => {
  const alert = await prisma.panicAlert.findUnique({ where: { id: alertId } })
  if (!alert) throw new AppError('Alert not found', 404)
  if (alert.estateId !== estateId) throw new AppError('Alert not from this estate', 403)

  return await prisma.panicAlert.update({
    where: { id: alertId },
    data: {
      status: 'FALSE_ALARM',
      resolvedBy: guardId,
      resolvedAt: new Date(),
    },
  })
}