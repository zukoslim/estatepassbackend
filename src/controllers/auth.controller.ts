import { Request, Response, NextFunction } from 'express'
import * as authService from '../services/auth.service'
import { successResponse, errorResponse } from '../utils/helpers'

export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return errorResponse(res, 'Email and password are required', 400)
    }

    const deviceInfo = req.headers['user-agent']
    const ipAddress = req.ip

    const result = await authService.loginService(
      email,
      password,
      deviceInfo,
      ipAddress
    )

    return successResponse(res, 'Login successful', result)
  } catch (error) {
    next(error)
  }
}

export const changePassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { currentPassword, newPassword } = req.body
    const userId = req.user!.userId

    if (!currentPassword || !newPassword) {
      return errorResponse(res, 'Current and new password are required', 400)
    }

    const result = await authService.changePasswordService(
      userId,
      currentPassword,
      newPassword
    )

    return successResponse(res, result.message)
  } catch (error) {
    next(error)
  }
}

export const logout = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { refreshToken } = req.body
    if (!refreshToken) {
      return errorResponse(res, 'Refresh token required', 400)
    }

    const result = await authService.logoutService(refreshToken)
    return successResponse(res, result.message)
  } catch (error) {
    next(error)
  }
}

export const refreshToken = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { refreshToken } = req.body
    if (!refreshToken) {
      return errorResponse(res, 'Refresh token required', 400)
    }

    const result = await authService.refreshTokenService(refreshToken)
    return successResponse(res, 'Token refreshed', result)
  } catch (error) {
    next(error)
  }
}
export const savePushToken = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user!.userId
    const { pushToken } = req.body
    if (!pushToken) return errorResponse(res, 'Push token is required', 400)
    await authService.savePushTokenService(userId, pushToken)
    return successResponse(res, 'Push token saved')
  } catch (error) {
    next(error)
  }
}