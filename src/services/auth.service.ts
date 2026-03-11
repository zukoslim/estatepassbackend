import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import prisma from '../config/database'
import { env } from '../config/env'
import { AppError } from '../middleware/errorHandler'
import { JwtPayload } from '../types'
import { generateTempPassword } from '../utils/crypto'
import crypto from 'crypto'

// Generate JWT token
const generateToken = (payload: JwtPayload): string => {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as any,
  })
}

// Generate refresh token
const generateRefreshToken = (): string => {
  return crypto.randomBytes(40).toString('hex')
}

// LOGIN
export const loginService = async (
  email: string,
  password: string,
  deviceInfo?: string,
  ipAddress?: string
) => {
  // 1. Find user by email
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    include: { estate: true },
  })

  if (!user) {
    throw new AppError('Invalid email or password', 401)
  }

  // 2. Check if user is active
  if (!user.isActive) {
    throw new AppError('Your account has been suspended. Contact your estate admin.', 403)
  }

  // 3. Verify password
  const isPasswordValid = await bcrypt.compare(password, user.password)
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401)
  }

  // 4. Generate tokens
  const payload: JwtPayload = {
    userId: user.id,
    estateId: user.estateId,
    role: user.role,
    email: user.email,
  }

  const accessToken = generateToken(payload)
  const refreshToken = generateRefreshToken()

  // 5. Save refresh token to DB
  await prisma.session.create({
    data: {
      userId: user.id,
      refreshToken,
      deviceInfo,
      ipAddress,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    },
  })

  // 6. Return user data (no password)
  const { password: _, ...userWithoutPassword } = user

  return {
    accessToken,
    refreshToken,
    isFirstLogin: user.isFirstLogin,
    user: userWithoutPassword,
  }
}

export const savePushTokenService = async (
  userId: string,
  pushToken: string
) => {
  return await prisma.user.update({
    where: { id: userId },
    data: { pushToken },
  })
}

// CHANGE PASSWORD
export const changePasswordService = async (
  userId: string,
  currentPassword: string,
  newPassword: string
) => {
  // 1. Get user
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) throw new AppError('User not found', 404)

  // 2. Verify current password
  const isValid = await bcrypt.compare(currentPassword, user.password)
  if (!isValid) throw new AppError('Current password is incorrect', 400)

  // 3. Validate new password strength
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/
  if (!passwordRegex.test(newPassword)) {
    throw new AppError(
      'Password must be at least 8 characters with uppercase, lowercase, number and special character',
      400
    )
  }

  // 4. Hash new password
  const hashedPassword = await bcrypt.hash(newPassword, 12)

  // 5. Update user
  await prisma.user.update({
    where: { id: userId },
    data: {
      password: hashedPassword,
      isFirstLogin: false,
    },
  })

  return { message: 'Password changed successfully' }
}

// LOGOUT
export const logoutService = async (refreshToken: string) => {
  await prisma.session.deleteMany({
    where: { refreshToken },
  })
  return { message: 'Logged out successfully' }
}

// REFRESH TOKEN
export const refreshTokenService = async (refreshToken: string) => {
  const session = await prisma.session.findUnique({
    where: { refreshToken },
    include: { user: true },
  })

  if (!session || session.expiresAt < new Date()) {
    throw new AppError('Invalid or expired refresh token', 401)
  }

  const payload: JwtPayload = {
    userId: session.user.id,
    estateId: session.user.estateId,
    role: session.user.role,
    email: session.user.email,
  }

  const newAccessToken = generateToken(payload)

  return { accessToken: newAccessToken }
}