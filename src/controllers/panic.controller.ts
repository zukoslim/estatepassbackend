import { Request, Response, NextFunction } from 'express'
import * as panicService from '../services/panic.service'
import { successResponse } from '../utils/helpers'

export const triggerPanic = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const residentId = req.user!.userId
    const estateId = req.user!.estateId!
    const { latitude, longitude } = req.body

    const alert = await panicService.triggerPanicService(
      residentId,
      estateId,
      latitude,
      longitude
    )

    // Also emit via WebSocket if available
    const io = req.app.get('io')
    if (io) {
      io.to(`estate_${estateId}`).emit('incoming_panic_alert', {
        alertId: alert.id,
        resident: {
          name: `${alert.resident.firstName} ${alert.resident.lastName}`,
          phone: alert.resident.phone,
          unit: alert.resident.unitNumber,
          block: alert.resident.blockNumber,
        },
        location: { latitude, longitude },
        timestamp: alert.createdAt,
        status: alert.status,
      })
    }

    return successResponse(res, 'Panic alert sent to all guards', alert, 201)
  } catch (error) {
    next(error)
  }
}

export const listAlerts = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const estateId = req.user!.estateId!
    const alerts = await panicService.listAlertsService(estateId)
    return successResponse(res, 'Alerts retrieved', alerts)
  } catch (error) {
    next(error)
  }
}

export const acknowledgeAlert = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const alertId = req.params.id as string
    const guardId = req.user!.userId
    const estateId = req.user!.estateId!
    const alert = await panicService.acknowledgeAlertService(alertId, guardId, estateId)

    const io = req.app.get('io')
    if (io) {
      io.to(`estate_${estateId}`).emit('alert_acknowledged', {
        alertId: alert.id,
        guardId,
        timestamp: new Date(),
      })
    }

    return successResponse(res, 'Alert acknowledged', alert)
  } catch (error) {
    next(error)
  }
}

export const resolveAlert = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const alertId = req.params.id as string
    const guardId = req.user!.userId
    const estateId = req.user!.estateId!
    const { note } = req.body
    const alert = await panicService.resolveAlertService(alertId, guardId, estateId, note)

    const io = req.app.get('io')
    if (io) {
      io.to(`estate_${estateId}`).emit('alert_resolved', {
        alertId: alert.id,
        guardId,
        note,
        timestamp: new Date(),
      })
    }

    return successResponse(res, 'Alert resolved', alert)
  } catch (error) {
    next(error)
  }
}

export const falseAlarm = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const alertId = req.params.id as string
    const guardId = req.user!.userId
    const estateId = req.user!.estateId!
    const alert = await panicService.falseAlarmService(alertId, guardId, estateId)

    const io = req.app.get('io')
    if (io) {
      io.to(`estate_${estateId}`).emit('alert_false_alarm', {
        alertId: alert.id,
        timestamp: new Date(),
      })
    }

    return successResponse(res, 'Marked as false alarm', alert)
  } catch (error) {
    next(error)
  }
}