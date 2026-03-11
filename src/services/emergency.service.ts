// import prisma from '../config/database'
// import { AppError } from '../middleware/errorHandler'
// import { generatePasscode } from '../utils/crypto'
// import { addDays } from '../utils/helpers'
// import { notifyResidentEmergencyCodeUsed } from './notification.service'

// // GENERATE EMERGENCY CODE
// export const generateEmergencyCodeService = async (
//   residentId: string,
//   estateId: string
// ) => {
//   const now = new Date()
//   const currentMonth = now.getMonth() + 1
//   const currentYear = now.getFullYear()

//   // Count how many codes created this month
//   const monthlyCount = await prisma.emergencyPasscode.count({
//     where: {
//       residentId,
//       estateId,
//       creationMonth: currentMonth,
//       creationYear: currentYear,
//     },
//   })

//   // Count active codes
//   const activeCount = await prisma.emergencyPasscode.count({
//     where: {
//       residentId,
//       estateId,
//       status: 'ACTIVE',
//       expiresAt: { gt: now },
//     },
//   })

//   // Rule: max 5 per month
//   // Can only create new ones if all 5 are used OR monthly limit not reached
//   if (monthlyCount >= 5 && activeCount > 0) {
//     throw new AppError(
//       `You have reached the limit of 5 emergency codes this month. 
//        You can create new ones once all active codes expire or are revoked.`,
//       400
//     )
//   }

//   if (monthlyCount >= 5 && activeCount === 0) {
//     // All 5 were used/revoked — allow creating again (resets effectively)
//   }

//   // Generate unique passcode for this estate
//   let passcode: string = ''
//   let isUnique = false

//   while (!isUnique) {
//     passcode = generatePasscode()
//     const existing = await prisma.emergencyPasscode.findFirst({
//       where: {
//         estateId,
//         passcode,
//         status: 'ACTIVE',
//         expiresAt: { gt: now },
//       },
//     })
//     if (!existing) isUnique = true
//   }

//   const expiresAt = addDays(now, 30)

//   const code = await prisma.emergencyPasscode.create({
//     data: {
//       residentId,
//       estateId,
//       passcode,
//       status: 'ACTIVE',
//       creationMonth: currentMonth,
//       creationYear: currentYear,
//       expiresAt,
//     },
//   })

//   return code
// }

// // LIST MY EMERGENCY CODES
// export const listEmergencyCodesService = async (residentId: string) => {
//   const now = new Date()
//   const currentMonth = now.getMonth() + 1
//   const currentYear = now.getFullYear()

//   // Auto-expire codes that have passed their expiry date
//   await prisma.emergencyPasscode.updateMany({
//     where: {
//       residentId,
//       status: 'ACTIVE',
//       expiresAt: { lt: now },
//     },
//     data: { status: 'EXPIRED' },
//   })

//   const codes = await prisma.emergencyPasscode.findMany({
//     where: { residentId },
//     orderBy: { createdAt: 'desc' },
//     include: {
//       usageLogs: {
//         orderBy: { usedAt: 'desc' },
//         take: 5,
//       },
//     },
//   })

//   // Monthly usage info
//   const monthlyCount = await prisma.emergencyPasscode.count({
//     where: {
//       residentId,
//       creationMonth: currentMonth,
//       creationYear: currentYear,
//     },
//   })

//   const activeCount = await prisma.emergencyPasscode.count({
//     where: {
//       residentId,
//       status: 'ACTIVE',
//       expiresAt: { gt: now },
//     },
//   })

//   return {
//     codes,
//     monthlyUsage: {
//       used: monthlyCount,
//       remaining: Math.max(0, 5 - monthlyCount),
//       canCreate: monthlyCount < 5 || activeCount === 0,
//     },
//   }
// }

// // REVOKE EMERGENCY CODE
// export const revokeEmergencyCodeService = async (
//   codeId: string,
//   residentId: string
// ) => {
//   const code = await prisma.emergencyPasscode.findUnique({
//     where: { id: codeId },
//   })

//   if (!code) throw new AppError('Emergency code not found', 404)
//   if (code.residentId !== residentId) {
//     throw new AppError('You do not have access to this code', 403)
//   }
//   if (code.status !== 'ACTIVE') {
//     throw new AppError('Code is already inactive', 400)
//   }

//   return await prisma.emergencyPasscode.update({
//     where: { id: codeId },
//     data: { status: 'REVOKED' },
//   })
// }

// // USE EMERGENCY CODE (called by guard verify-pass)
// export const useEmergencyCodeService = async (
//   codeId: string,
//   guardId: string,
//   estateId: string
// ) => {
//   const code = await prisma.emergencyPasscode.findUnique({
//     where: { id: codeId },
//     include: {
//       resident: {
//         select: {
//           id: true,
//           firstName: true,
//           lastName: true,
//           unitNumber: true,
//           blockNumber: true,
//           pushToken: true,
//         },
//       },
//     },
//   })

//   if (!code) throw new AppError('Emergency code not found', 404)
//   if (code.estateId !== estateId) throw new AppError('Code not from this estate', 403)
//   if (code.status !== 'ACTIVE') throw new AppError('Emergency code is not active', 400)
//   if (code.expiresAt < new Date()) throw new AppError('Emergency code has expired', 400)

//   // Log usage
//   await prisma.emergencyCodeUsage.create({
//     data: {
//       codeId: code.id,
//       guardId,
//     },
//   })

//   // Increment usage count
//   await prisma.emergencyPasscode.update({
//     where: { id: codeId },
//     data: { usageCount: { increment: 1 } },
//   })

//   // Create entry log
//   const entryLog = await prisma.entryLog.create({
//     data: {
//       estateId,
//       guardId,
//       residentId: code.resident.id,
//       visitorName: 'Emergency Access',
//       hostName: `${code.resident.firstName} ${code.resident.lastName}`,
//       hostUnit: code.resident.unitNumber,
//       entryMethod: 'EMERGENCY_CODE',
//       status: 'GRANTED',
//       entryTime: new Date(),
//       isExited: false,
//     },
//   })

//   // TODO: notify resident push notification

//   await notifyResidentEmergencyCodeUsed(
//   code.resident.id,
//   new Date()
// )

//   return {
//     entryLog,
//     resident: code.resident,
//     message: 'Emergency code accepted. Entry granted.',
//   }
// }

import prisma from '../config/database'
import { AppError } from '../middleware/errorHandler'
import { generatePasscode } from '../utils/crypto'
import { addDays } from '../utils/helpers'
import { notifyResidentEmergencyCodeUsed } from './notification.service'

// helper
const diffInMinutes = (from: Date, to: Date) =>
  Math.round((to.getTime() - from.getTime()) / 60000)

const formatDuration = (mins: number) => {
  if (mins < 60) return `${mins}m inside`
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return m > 0 ? `${h}h ${m}m inside` : `${h}h inside`
}

// GENERATE EMERGENCY CODE — now accepts assignedLabel
export const generateEmergencyCodeService = async (
  residentId: string,
  estateId: string,
  assignedLabel: string = 'Visitor'
) => {
  const now = new Date()
  const currentMonth = now.getMonth() + 1
  const currentYear = now.getFullYear()

  const monthlyCount = await prisma.emergencyPasscode.count({
    where: { residentId, estateId, creationMonth: currentMonth, creationYear: currentYear },
  })

  const activeCount = await prisma.emergencyPasscode.count({
    where: { residentId, estateId, status: 'ACTIVE', expiresAt: { gt: now } },
  })

  if (monthlyCount >= 5 && activeCount > 0) {
    throw new AppError(
      'You have reached the limit of 5 emergency codes this month. You can create new ones once all active codes expire or are revoked.',
      400
    )
  }

  let passcode: string = ''
  let isUnique = false

  while (!isUnique) {
    passcode = generatePasscode()
    const existing = await prisma.emergencyPasscode.findFirst({
      where: { estateId, passcode, status: 'ACTIVE', expiresAt: { gt: now } },
    })
    if (!existing) isUnique = true
  }

  const expiresAt = addDays(now, 30)

  const code = await prisma.emergencyPasscode.create({
    data: {
      residentId,
      estateId,
      passcode,
      assignedLabel: assignedLabel.trim() || 'Visitor',
      status: 'ACTIVE',
      creationMonth: currentMonth,
      creationYear: currentYear,
      expiresAt,
    },
  })

  return code
}

// LIST MY EMERGENCY CODES — unchanged logic, just include logs count
export const listEmergencyCodesService = async (residentId: string) => {
  const now = new Date()
  const currentMonth = now.getMonth() + 1
  const currentYear = now.getFullYear()

  await prisma.emergencyPasscode.updateMany({
    where: { residentId, status: 'ACTIVE', expiresAt: { lt: now } },
    data: { status: 'EXPIRED' },
  })

  const codes = await prisma.emergencyPasscode.findMany({
    where: { residentId },
    orderBy: { createdAt: 'desc' },
    include: {
      usageLogs: { orderBy: { usedAt: 'desc' }, take: 5 },
      logs: { orderBy: { timestamp: 'desc' }, take: 1 },
    },
  })

  const monthlyCount = await prisma.emergencyPasscode.count({
    where: { residentId, creationMonth: currentMonth, creationYear: currentYear },
  })

  const activeCount = await prisma.emergencyPasscode.count({
    where: { residentId, status: 'ACTIVE', expiresAt: { gt: now } },
  })

  return {
    codes,
    monthlyUsage: {
      used: monthlyCount,
      remaining: Math.max(0, 5 - monthlyCount),
      canCreate: monthlyCount < 5 || activeCount === 0,
    },
  }
}

// REVOKE EMERGENCY CODE — unchanged
export const revokeEmergencyCodeService = async (
  codeId: string,
  residentId: string
) => {
  const code = await prisma.emergencyPasscode.findUnique({ where: { id: codeId } })
  if (!code) throw new AppError('Emergency code not found', 404)
  if (code.residentId !== residentId) throw new AppError('You do not have access to this code', 403)
  if (code.status !== 'ACTIVE') throw new AppError('Code is already inactive', 400)

  return await prisma.emergencyPasscode.update({
    where: { id: codeId },
    data: { status: 'REVOKED' },
  })
}

// USE EMERGENCY CODE — now toggles ENTRY/EXIT and logs it
export const useEmergencyCodeService = async (
  codeId: string,
  guardId: string,
  estateId: string
) => {
  const code = await prisma.emergencyPasscode.findUnique({
    where: { id: codeId },
    include: {
      resident: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          unitNumber: true,
          blockNumber: true,
          pushToken: true,
        },
      },
    },
  })

  if (!code) throw new AppError('Emergency code not found', 404)
  if (code.estateId !== estateId) throw new AppError('Code not from this estate', 403)
  if (code.status !== 'ACTIVE') throw new AppError('Emergency code is not active', 400)
  if (code.expiresAt < new Date()) throw new AppError('Emergency code has expired', 400)

  // Toggle logic
  const nextAction = code.lastAction === 'ENTRY' ? 'EXIT' : 'ENTRY'
  const now = new Date()

  let durationMins: number | null = null
  let durationText: string | null = null

  if (nextAction === 'EXIT' && code.lastActionAt) {
    durationMins = diffInMinutes(code.lastActionAt, now)
    durationText = formatDuration(durationMins)
  }

  // Log this action
  await prisma.emergencyPasscodeLog.create({
    data: {
      passcodeId: code.id,
      action: nextAction,
      guardId,
      timestamp: now,
      durationMins,
    },
  })

  // Update code state
  await prisma.emergencyPasscode.update({
    where: { id: codeId },
    data: {
      lastAction: nextAction,
      lastActionAt: now,
      useCount: { increment: 1 },
      usageCount: { increment: 1 },
    },
  })

  // Log to EntryLog
  const entryLog = await prisma.entryLog.create({
    data: {
      estateId,
      guardId,
      residentId: code.resident.id,
      visitorName: `${code.assignedLabel} (Emergency)`,
      hostName: `${code.resident.firstName} ${code.resident.lastName}`,
      hostUnit: code.resident.unitNumber,
      entryMethod: 'EMERGENCY_CODE',
      status: nextAction === 'ENTRY' ? 'GRANTED' : 'EXITED',
      entryTime: nextAction === 'ENTRY' ? now : undefined,
      exitTime: nextAction === 'EXIT' ? now : undefined,
      isExited: nextAction === 'EXIT',
    },
  })

  await notifyResidentEmergencyCodeUsed(code.resident.id, now)

  const isReEntry = nextAction === 'ENTRY' && code.useCount > 0

  return {
    entryLog,
    resident: code.resident,
    action: nextAction,
    isReEntry,
    label: code.assignedLabel,
    duration: durationText,
    message:
      nextAction === 'ENTRY'
        ? isReEntry
          ? `Re-entry granted for ${code.assignedLabel}`
          : `Entry granted for ${code.assignedLabel}`
        : `Exit recorded for ${code.assignedLabel} · ${durationText}`,
  }
}

// GET LOGS FOR A CODE
export const getEmergencyCodeLogsService = async (
  codeId: string,
  residentId: string
) => {
  const code = await prisma.emergencyPasscode.findUnique({ where: { id: codeId } })
  if (!code) throw new AppError('Emergency code not found', 404)
  if (code.residentId !== residentId) throw new AppError('Access denied', 403)

  const logs = await prisma.emergencyPasscodeLog.findMany({
    where: { passcodeId: codeId },
    orderBy: { timestamp: 'asc' },
    include: {
      guard: { select: { firstName: true, lastName: true } },
    },
  })

  return {
    code: {
      assignedLabel: code.assignedLabel,
      passcode: code.passcode,
      status: code.status,
      lastAction: code.lastAction,
      useCount: code.useCount,
      isInsideNow: code.lastAction === 'ENTRY',
    },
    logs: logs.map((l) => ({
      id: l.id,
      action: l.action,
      timestamp: l.timestamp,
      duration: l.durationMins ? formatDuration(l.durationMins) : null,
      guard: `${l.guard.firstName} ${l.guard.lastName}`,
    })),
  }
}