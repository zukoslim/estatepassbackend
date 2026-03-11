import { Request, Response, NextFunction } from 'express'
import * as passService from '../services/pass.service'
import { successResponse, errorResponse } from '../utils/helpers'
import { prisma } from '../config/database'  // ← add this

export const generatePass = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { visitorName, visitorPhone, purposeOfVisit, vehiclePlate, expectedTime } = req.body
    if (!visitorName) {
      return errorResponse(res, 'Visitor name is required', 400)
    }
    const residentId = req.user!.userId
    const estateId = req.user!.estateId!

    const pass = await passService.generatePassService(residentId, estateId, {
      visitorName,
      visitorPhone,
      purposeOfVisit,
      vehiclePlate,
      expectedTime: expectedTime ? new Date(expectedTime) : undefined,
    })
    return successResponse(res, 'Visitor pass generated', pass, 201)
  } catch (error) {
    next(error)
  }
}

export const listMyPasses = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const residentId = req.user!.userId
    const passes = await passService.listMyPassesService(residentId)
    return successResponse(res, 'Passes retrieved', passes)
  } catch (error) {
    next(error)
  }
}

export const getPass = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const passId = req.params.id as string
    const residentId = req.user!.userId
    const pass = await passService.getPassService(passId, residentId)
    return successResponse(res, 'Pass retrieved', pass)
  } catch (error) {
    next(error)
  }
}

export const revokePass = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const passId = req.params.id as string
    const residentId = req.user!.userId
    const pass = await passService.revokePassService(passId, residentId)
    return successResponse(res, 'Pass revoked successfully', pass)
  } catch (error) {
    next(error)
  }
}

export const verifyPass = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { qrData, passcode } = req.body
    const guardId = req.user!.userId
    const estateId = req.user!.estateId!

    const result = await passService.verifyPassService(estateId, guardId, {
      qrData,
      passcode,
    })
    return successResponse(res, result.message, result)
  } catch (error) {
    next(error)
  }
}

export const grantEntry = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const passId = req.params.id as string
    const guardId = req.user!.userId
    const estateId = req.user!.estateId!
    const log = await passService.grantEntryService(passId, guardId, estateId)
    return successResponse(res, 'Entry granted', log)
  } catch (error) {
    next(error)
  }
}

export const logExit = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const logId = req.params.logId as string
    const guardId = req.user!.userId
    const estateId = req.user!.estateId!
    const log = await passService.logExitService(logId, guardId, estateId)
    return successResponse(res, 'Exit logged', log)
  } catch (error) {
    next(error)
  }
}

export const getActiveEntries = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const estateId = req.user!.estateId!
    const entries = await passService.getActiveEntriesService(estateId)
    return successResponse(res, 'Active entries retrieved', entries)
  } catch (error) {
    next(error)
  }
}

export const getTodayLogs = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const estateId = req.user!.estateId!
    const logs = await passService.getTodayLogsService(estateId)
    return successResponse(res, 'Today logs retrieved', logs)
  } catch (error) {
    next(error)
  }
}

export const getResidentProfile = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const resident = await prisma.user.findUnique({
      where: { id: req.params.residentId as string },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phone: true,
        unitNumber: true,
        blockNumber: true,
        // profileImage: true,
        estate: { select: { name: true } },
      },
    })
    if (!resident) return errorResponse(res, 'Resident not found', 404)
    return successResponse(res, 'Resident profile', resident)
  } catch (error) {
    next(error)
  }
}