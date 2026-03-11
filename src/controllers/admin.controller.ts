import { Request, Response, NextFunction } from 'express'
import * as adminService from '../services/admin.service'
import { successResponse, errorResponse } from '../utils/helpers'

export const createGuard = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { firstName, lastName, email, phone } = req.body
    if (!firstName || !lastName || !email || !phone) {
      return errorResponse(res, 'All fields are required', 400)
    }
    const estateId = req.user!.estateId!
    const createdBy = req.user!.userId

    const guard = await adminService.createGuardService(estateId, createdBy, {
      firstName, lastName, email, phone,
    })
    return successResponse(res, 'Guard created successfully', guard, 201)
  } catch (error) {
    next(error)
  }
}

export const createResident = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      firstName, lastName, email, phone,
      unitNumber, blockNumber, houseAddress,
      livingAlone, occupantCount,
      emergencyContactName, emergencyContactPhone,
    } = req.body

    if (!firstName || !lastName || !email || !phone || !unitNumber || !blockNumber || !houseAddress) {
      return errorResponse(res, 'Required fields missing', 400)
    }

    const estateId = req.user!.estateId!
    const createdBy = req.user!.userId

    const resident = await adminService.createResidentService(estateId, createdBy, {
      firstName, lastName, email, phone,
      unitNumber, blockNumber, houseAddress,
      livingAlone: livingAlone ?? true,
      occupantCount, emergencyContactName, emergencyContactPhone,
    })
    return successResponse(res, 'Resident created successfully', resident, 201)
  } catch (error) {
    next(error)
  }
}

export const listGuards = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const estateId = req.user!.estateId!
    const guards = await adminService.listGuardsService(estateId)
    return successResponse(res, 'Guards retrieved', guards)
  } catch (error) {
    next(error)
  }
}

export const listResidents = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const estateId = req.user!.estateId!
    const residents = await adminService.listResidentsService(estateId)
    return successResponse(res, 'Residents retrieved', residents)
  } catch (error) {
    next(error)
  }
}

export const suspendUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const estateId = req.user!.estateId!
    const userId = req.params.id as string
    const user = await adminService.suspendUserService(estateId, userId)
    return successResponse(res, 'User suspended successfully', user)
  } catch (error) {
    next(error)
  }
}

export const activateUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const estateId = req.user!.estateId!
    const userId = req.params.id as string
    const user = await adminService.activateUserService(estateId, userId)
    return successResponse(res, 'User activated successfully', user)
  } catch (error) {
    next(error)
  }
}

export const getDashboard = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const estateId = req.user!.estateId!
    const data = await adminService.getEstateDashboardService(estateId)
    return successResponse(res, 'Dashboard data retrieved', data)
  } catch (error) {
    next(error)
  }
}