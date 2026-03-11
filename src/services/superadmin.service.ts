import bcrypt from 'bcryptjs'
import prisma from '../config/database'
import { AppError } from '../middleware/errorHandler'
import { generateTempPassword } from '../utils/crypto'
import { sendWelcomeEmail } from './email.service'

// CREATE ESTATE
export const createEstateService = async (data: {
  name: string
  address: string
  city: string
  state: string
  country?: string
  code: string
}) => {
  // Check code is unique
  const existing = await prisma.estate.findUnique({
    where: { code: data.code.toUpperCase() },
  })
  if (existing) {
    throw new AppError('Estate code already exists', 400)
  }

  const estate = await prisma.estate.create({
    data: {
      ...data,
      code: data.code.toUpperCase(),
    },
  })

  return estate
}

// LIST ALL ESTATES
export const listEstatesService = async () => {
  const estates = await prisma.estate.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      _count: {
        select: {
          users: true,
        },
      },
    },
  })
  return estates
}

// CREATE CSO FOR ESTATE
export const createCSOService = async (
  estateId: string,
  data: {
    firstName: string
    lastName: string
    email: string
    phone: string
  }
) => {
  // Check estate exists
  const estate = await prisma.estate.findUnique({ where: { id: estateId } })
  if (!estate) throw new AppError('Estate not found', 404)

  // Check email not taken
  const existing = await prisma.user.findUnique({
    where: { email: data.email.toLowerCase() },
  })
  if (existing) throw new AppError('Email already in use', 400)

  // Generate temp password
  const tempPassword = generateTempPassword()
  const hashedPassword = await bcrypt.hash(tempPassword, 12)

  const cso = await prisma.user.create({
    data: {
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email.toLowerCase(),
      phone: data.phone,
      password: hashedPassword,
      role: 'ADMIN',
      isFirstLogin: true,
      estateId,
    },
  })

  // Send welcome email
  await sendWelcomeEmail(cso.email, cso.firstName, tempPassword, estate.name)

  const { password: _, ...csoWithoutPassword } = cso
  return csoWithoutPassword
}

// CREATE ANOTHER SUPERADMIN
export const createSuperAdminService = async (data: {
  firstName: string
  lastName: string
  email: string
  phone: string
}) => {
  const existing = await prisma.user.findUnique({
    where: { email: data.email.toLowerCase() },
  })
  if (existing) throw new AppError('Email already in use', 400)

  const tempPassword = generateTempPassword()
  const hashedPassword = await bcrypt.hash(tempPassword, 12)

  const admin = await prisma.user.create({
    data: {
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email.toLowerCase(),
      phone: data.phone,
      password: hashedPassword,
      role: 'SUPERADMIN',
      isFirstLogin: true,
    },
  })

  // Send welcome email (no estate name for superadmin)
  await sendWelcomeEmail(admin.email, admin.firstName, tempPassword, 'Estate Pass Platform')

  const { password: _, ...adminWithoutPassword } = admin
  return adminWithoutPassword
}

// LIST ALL SUPERADMINS
export const listSuperAdminsService = async () => {
  const admins = await prisma.user.findMany({
    where: { role: 'SUPERADMIN' },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      isActive: true,
      isFirstLogin: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
  })
  return admins
}

export const getEstateService = async (estateId: string) => {
  const estate = await prisma.estate.findUnique({
    where: { id: estateId },
    include: {
      _count: {
        select: {
          users: true,
        },
      },
      users: {
        where: { role: 'ADMIN' },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
          isActive: true,
          isFirstLogin: true,
        },
      },
    },
  })

  if (!estate) throw new AppError('Estate not found', 404)

  return estate
}