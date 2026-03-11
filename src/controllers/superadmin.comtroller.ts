import { Request, Response, NextFunction } from 'express'
import * as superAdminService from '../services/superadmin.service'
import { successResponse, errorResponse } from '../utils/helpers'

export const createEstate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, address, city, state, country, code } = req.body
    if (!name || !address || !city || !state || !code) {
      return errorResponse(res, 'Name, address, city, state and code are required', 400)
    }
    const estate = await superAdminService.createEstateService({
      name, address, city, state, country, code,
    })
    return successResponse(res, 'Estate created successfully', estate, 201)
  } catch (error) {
    next(error)
  }
}

export const listEstates = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const estates = await superAdminService.listEstatesService()
    return successResponse(res, 'Estates retrieved', estates)
  } catch (error) {
    next(error)
  }
}

export const createCSO = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // const { id: estateId } = req.params
    const estateId = req.params.id as string
    const { firstName, lastName, email, phone } = req.body
    if (!firstName || !lastName || !email || !phone) {
      return errorResponse(res, 'All fields are required', 400)
    }
    const cso = await superAdminService.createCSOService(estateId, {
      firstName, lastName, email, phone,
    })
    return successResponse(res, 'CSO created successfully', cso, 201)
  } catch (error) {
    next(error)
  }
}

export const createSuperAdmin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { firstName, lastName, email, phone } = req.body
    if (!firstName || !lastName || !email || !phone) {
      return errorResponse(res, 'All fields are required', 400)
    }
    const admin = await superAdminService.createSuperAdminService({
      firstName, lastName, email, phone,
    })
    return successResponse(res, 'Super admin created successfully', admin, 201)
  } catch (error) {
    next(error)
  }
}

export const listSuperAdmins = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const admins = await superAdminService.listSuperAdminsService()
    return successResponse(res, 'Super admins retrieved', admins)
  } catch (error) {
    next(error)
  }
}

export const getEstate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const estateId = req.params.id as string
    const estate = await superAdminService.getEstateService(estateId)
    return successResponse(res, 'Estate retrieved', estate)
  } catch (error) {
    next(error)
  }
}