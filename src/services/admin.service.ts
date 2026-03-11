import bcrypt from 'bcryptjs'
import prisma from '../config/database'
import { AppError } from '../middleware/errorHandler'
import { generateTempPassword } from '../utils/crypto'
import { sendWelcomeEmail } from './email.service'

// CREATE GUARD — role always set to GUARD
export const createGuardService = async (
  estateId: string,
  createdBy: string,
  data: {
    firstName: string
    lastName: string
    email: string
    phone: string
  }
) => {
  // Verify estate exists
  const estate = await prisma.estate.findUnique({ where: { id: estateId } })
  if (!estate) throw new AppError('Estate not found', 404)

  // Check email not taken
  const existing = await prisma.user.findUnique({
    where: { email: data.email.toLowerCase() },
  })
  if (existing) throw new AppError('Email already in use', 400)

  const tempPassword = generateTempPassword()
  const hashedPassword = await bcrypt.hash(tempPassword, 12)

  const guard = await prisma.user.create({
    data: {
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email.toLowerCase(),
      phone: data.phone,
      password: hashedPassword,
      role: 'GUARD',          // always GUARD, never from frontend
      isFirstLogin: true,
      isActive: true,
      estateId,
      createdBy,
    },
  })

  await sendWelcomeEmail(guard.email, guard.firstName, tempPassword, estate.name)

  const { password: _, ...guardWithoutPassword } = guard
  return { ...guardWithoutPassword, tempPassword }
}

// CREATE RESIDENT — role always set to RESIDENT
export const createResidentService = async (
  estateId: string,
  createdBy: string,
  data: {
    firstName: string
    lastName: string
    email: string
    phone: string
    unitNumber: string
    blockNumber: string
    houseAddress: string
    livingAlone: boolean
    occupantCount?: number
    emergencyContactName?: string
    emergencyContactPhone?: string
  }
) => {
  const estate = await prisma.estate.findUnique({ where: { id: estateId } })
  if (!estate) throw new AppError('Estate not found', 404)

  const existing = await prisma.user.findUnique({
    where: { email: data.email.toLowerCase() },
  })
  if (existing) throw new AppError('Email already in use', 400)

  const tempPassword = generateTempPassword()
  const hashedPassword = await bcrypt.hash(tempPassword, 12)

  const resident = await prisma.user.create({
    data: {
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email.toLowerCase(),
      phone: data.phone,
      password: hashedPassword,
      role: 'RESIDENT',       // always RESIDENT, never from frontend
      isFirstLogin: true,
      isActive: true,
      estateId,
      createdBy,
      unitNumber: data.unitNumber,
      blockNumber: data.blockNumber,
      houseAddress: data.houseAddress,
      livingAlone: data.livingAlone,
      occupantCount: data.occupantCount || 1,
      emergencyContactName: data.emergencyContactName,
      emergencyContactPhone: data.emergencyContactPhone,
    },
  })

  await sendWelcomeEmail(resident.email, resident.firstName, tempPassword, estate.name)
  console.log(`🔑 Temp password for ${resident.email}: ${tempPassword}`)        
  

  const { password: _, ...residentWithoutPassword } = resident
  return { ...residentWithoutPassword, tempPassword }
}


// LIST GUARDS IN ESTATE
export const listGuardsService = async (estateId: string) => {
  return await prisma.user.findMany({
    where: { estateId, role: 'GUARD' },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      isFirstLogin: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
  })
}

// LIST RESIDENTS IN ESTATE
export const listResidentsService = async (estateId: string) => {
  return await prisma.user.findMany({
    where: { estateId, role: 'RESIDENT' },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      isFirstLogin: true,
      unitNumber: true,
      blockNumber: true,
      houseAddress: true,
      livingAlone: true,
      occupantCount: true,
      emergencyContactName: true,
      emergencyContactPhone: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
  })
}

// SUSPEND USER
export const suspendUserService = async (
  estateId: string,
  userId: string
) => {
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) throw new AppError('User not found', 404)

  // CSO can only suspend users in their own estate
  if (user.estateId !== estateId) {
    throw new AppError('User does not belong to your estate', 403)
  }

  // CSO cannot suspend another CSO or superadmin
  if (user.role === 'ADMIN' || user.role === 'SUPERADMIN') {
    throw new AppError('You cannot suspend this user', 403)
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { isActive: false },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      role: true,
      isActive: true,
    },
  })

  return updated
}

// ACTIVATE USER
export const activateUserService = async (
  estateId: string,
  userId: string
) => {
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) throw new AppError('User not found', 404)

  if (user.estateId !== estateId) {
    throw new AppError('User does not belong to your estate', 403)
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { isActive: true },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      role: true,
      isActive: true,
    },
  })

  return updated
}

// GET ESTATE DASHBOARD STATS
export const getEstateDashboardService = async (estateId: string) => {
  const [estate, totalResidents, totalGuards, activeResidents, activeGuards] =
    await Promise.all([
      prisma.estate.findUnique({ where: { id: estateId } }),
      prisma.user.count({ where: { estateId, role: 'RESIDENT' } }),
      prisma.user.count({ where: { estateId, role: 'GUARD' } }),
      prisma.user.count({ where: { estateId, role: 'RESIDENT', isActive: true } }),
      prisma.user.count({ where: { estateId, role: 'GUARD', isActive: true } }),
    ])

  return {
    estate,
    stats: {
      totalResidents,
      totalGuards,
      activeResidents,
      activeGuards,
      suspendedResidents: totalResidents - activeResidents,
      suspendedGuards: totalGuards - activeGuards,
    },
  }
}