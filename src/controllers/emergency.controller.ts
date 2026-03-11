// import { Request, Response, NextFunction } from 'express'
// import * as emergencyService from '../services/emergency.service'
// import { successResponse, errorResponse } from '../utils/helpers'

// export const generateEmergencyCode = async (
//   req: Request,
//   res: Response,
//   next: NextFunction
// ) => {
//   try {
//     const residentId = req.user!.userId
//     const estateId = req.user!.estateId!
//     const code = await emergencyService.generateEmergencyCodeService(
//       residentId,
//       estateId
//     )
//     return successResponse(res, 'Emergency code generated', code, 201)
//   } catch (error) {
//     next(error)
//   }
// }

// export const listEmergencyCodes = async (
//   req: Request,
//   res: Response,
//   next: NextFunction
// ) => {
//   try {
//     const residentId = req.user!.userId
//     const data = await emergencyService.listEmergencyCodesService(residentId)
//     return successResponse(res, 'Emergency codes retrieved', data)
//   } catch (error) {
//     next(error)
//   }
// }

// export const revokeEmergencyCode = async (
//   req: Request,
//   res: Response,
//   next: NextFunction
// ) => {
//   try {
//     const codeId = req.params.id as string
//     const residentId = req.user!.userId
//     const code = await emergencyService.revokeEmergencyCodeService(
//       codeId,
//       residentId
//     )
//     return successResponse(res, 'Emergency code revoked', code)
//   } catch (error) {
//     next(error)
//   }
// }

import { Request, Response, NextFunction } from 'express'
import * as emergencyService from '../services/emergency.service'
import { successResponse } from '../utils/helpers'

export const generateEmergencyCode = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const residentId = req.user!.userId
    const estateId = req.user!.estateId!
    const { assignedLabel } = req.body       // ← new
    const code = await emergencyService.generateEmergencyCodeService(
      residentId,
      estateId,
      assignedLabel
    )
    return successResponse(res, 'Emergency code generated', code, 201)
  } catch (error) {
    next(error)
  }
}

export const listEmergencyCodes = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const residentId = req.user!.userId
    const data = await emergencyService.listEmergencyCodesService(residentId)
    return successResponse(res, 'Emergency codes retrieved', data)
  } catch (error) {
    next(error)
  }
}

export const revokeEmergencyCode = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const codeId = req.params.id as string
    const residentId = req.user!.userId
    const code = await emergencyService.revokeEmergencyCodeService(codeId, residentId)
    return successResponse(res, 'Emergency code revoked', code)
  } catch (error) {
    next(error)
  }
}

// ← new
export const getEmergencyCodeLogs = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const codeId = req.params.id as string
    const residentId = req.user!.userId
    const data = await emergencyService.getEmergencyCodeLogsService(codeId, residentId)
    return successResponse(res, 'Code logs retrieved', data)
  } catch (error) {
    next(error)
  }
}