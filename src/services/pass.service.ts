import prisma from '../config/database'
import { AppError } from '../middleware/errorHandler'
import { encrypt, generatePasscode } from '../utils/crypto'
import {
  notifyResidentEntry,
  notifyResidentExit,
  notifyResidentEmergencyCodeUsed,
} from './notification.service'

// GENERATE VISITOR PASS
export const generatePassService = async (
  residentId: string,
  estateId: string,
  data: {
    visitorName: string
    visitorPhone?: string
    purposeOfVisit?: string
    vehiclePlate?: string
    expectedTime?: Date
  }
) => {
  // Build QR payload
  const qrPayload = {
    residentId,
    estateId,
    visitorName: data.visitorName,
    createdAt: new Date().toISOString(),
    nonce: Math.random().toString(36).substring(2),
  }

  // Encrypt QR data
  const qrData = encrypt(JSON.stringify(qrPayload))

  // Generate 6-digit passcode — ensure unique in estate
  let passcode: string = ''
  let isUnique = false

  while (!isUnique) {
    passcode = generatePasscode()
    const existing = await prisma.visitorPass.findFirst({
      where: {
        estateId,
        passcode,
        status: 'ACTIVE',
      },
    })
    if (!existing) isUnique = true
  }

  const pass = await prisma.visitorPass.create({
    data: {
      residentId,
      estateId,
      visitorName: data.visitorName,
      visitorPhone: data.visitorPhone,
      purposeOfVisit: data.purposeOfVisit,
      vehiclePlate: data.vehiclePlate,
      expectedTime: data.expectedTime,
      qrData,
      passcode,
      status: 'ACTIVE',
    },
    include: {
      resident: {
        select: {
          firstName: true,
          lastName: true,
          unitNumber: true,
          blockNumber: true,
        },
      },
    },
  })

  return pass
}

// LIST MY PASSES (resident)
export const listMyPassesService = async (residentId: string) => {
  return await prisma.visitorPass.findMany({
    where: { residentId },
    orderBy: { createdAt: 'desc' },
    include: {
      entryLogs: {
        select: {
          id: true,
          entryTime: true,
          exitTime: true,
          isExited: true,
          status: true,
          verifiedAt: true,
        },
      },
    },
  })
}

// GET PASS DETAILS
export const getPassService = async (
  passId: string,
  residentId: string
) => {
  const pass = await prisma.visitorPass.findUnique({
    where: { id: passId },
    include: {
      entryLogs: {
        include: {
          guard: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
        },
        orderBy: { verifiedAt: 'desc' },
      },
    },
  })

  if (!pass) throw new AppError('Pass not found', 404)
  if (pass.residentId !== residentId) {
    throw new AppError('You do not have access to this pass', 403)
  }

  return pass
}

// REVOKE PASS
export const revokePassService = async (
  passId: string,
  residentId: string
) => {
  const pass = await prisma.visitorPass.findUnique({ where: { id: passId } })
  if (!pass) throw new AppError('Pass not found', 404)
  if (pass.residentId !== residentId) {
    throw new AppError('You do not have access to this pass', 403)
  }
  if (pass.status === 'USED') {
    throw new AppError('Cannot revoke a pass that has already been used', 400)
  }
  if (pass.status === 'REVOKED') {
    throw new AppError('Pass is already revoked', 400)
  }

  return await prisma.visitorPass.update({
    where: { id: passId },
    data: { status: 'REVOKED' },
  })
}

// VERIFY PASS (guard scans QR or enters passcode)
export const verifyPassService = async (
  estateId: string,
  guardId: string,
  input: { qrData?: string; passcode?: string }
) => {
  if (!input.qrData && !input.passcode) {
    throw new AppError('QR data or passcode is required', 400)
  }

  let pass

  if (input.passcode) {
    // First check if it's an emergency code
    const emergencyCode = await prisma.emergencyPasscode.findFirst({
      where: {
        estateId,
        passcode: input.passcode,
        status: 'ACTIVE',
        expiresAt: { gt: new Date() },
      },
      include: {
        resident: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            unitNumber: true,
            blockNumber: true,
            phone: true,
          },
        },
      },
    })

    // if (emergencyCode) {
    //   return {
    //     type: 'EMERGENCY_CODE',
    //     scanResult: 'READY',
    //     emergencyCode,
    //     resident: emergencyCode.resident,
    //        pass: { 
    //   id: emergencyCode.id, 
    //   visitorName: 'Emergency Code Entry',
    //   passcode: emergencyCode.passcode,
    // },
    // message: 'Emergency code is valid. Grant entry.',
  
    //   }
    // }


    if (emergencyCode) {
  const nextAction = emergencyCode.lastAction === 'ENTRY' ? 'EXIT' : 'ENTRY'
  const isReEntry = nextAction === 'ENTRY' && emergencyCode.useCount > 0

  return {
    type: 'EMERGENCY_CODE',
    scanResult: 'READY',
    emergencyCode,
    resident: emergencyCode.resident,
    nextAction,
    isReEntry,
    label: emergencyCode.assignedLabel,
    pass: {
      id: emergencyCode.id,
      visitorName: emergencyCode.assignedLabel,
      passcode: emergencyCode.passcode,
    },
    message:
      nextAction === 'ENTRY'
        ? isReEntry
          ? `Re-entry — ${emergencyCode.assignedLabel}`
          : `Entry — ${emergencyCode.assignedLabel}`
        : `Exit — ${emergencyCode.assignedLabel}`,
  }
}
    // Then check visitor pass
    pass = await prisma.visitorPass.findFirst({
      where: { estateId, passcode: input.passcode },
      include: {
        resident: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            unitNumber: true,
            blockNumber: true,
            phone: true,
          },
        },
        entryLogs: {
          orderBy: { verifiedAt: 'desc' },
          take: 1,
        },
      },
    })
  } else if (input.qrData) {
    pass = await prisma.visitorPass.findUnique({
      where: { qrData: input.qrData },
      include: {
        resident: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            unitNumber: true,
            blockNumber: true,
            phone: true,
          },
        },
        entryLogs: {
          orderBy: { verifiedAt: 'desc' },
          take: 1,
        },
      },
    })
  }

  if (!pass) {
    return {
      type: 'VISITOR_PASS',
      scanResult: 'INVALID',
      message: 'Pass not found. It may be invalid or from another estate.',
    }
  }

  // Check pass belongs to this estate
  if (pass.estateId !== estateId) {
    return {
      type: 'VISITOR_PASS',
      scanResult: 'INVALID',
      message: 'This pass does not belong to this estate.',
    }
  }

  const latestLog = pass.entryLogs[0]

  // Determine scan result state
  if (pass.status === 'REVOKED') {
    return {
      type: 'VISITOR_PASS',
      scanResult: 'REVOKED',
      pass,
      resident: pass.resident,
      message: 'This pass has been revoked by the resident.',
    }
  }

  if (pass.status === 'ACTIVE') {
    return {
      type: 'VISITOR_PASS',
      scanResult: 'READY',
      pass,
      resident: pass.resident,
      message: 'Pass is valid. You can grant entry.',
    }
  }

  if (pass.status === 'USED') {
    // Used but visitor hasn't exited yet
    if (latestLog && !latestLog.isExited) {
      return {
        type: 'VISITOR_PASS',
        scanResult: 'AWAITING_EXIT',
        pass,
        resident: pass.resident,
        entryLog: latestLog,
        message: 'Visitor is currently inside. Log exit when they leave.',
      }
    }

    // Used and already exited
    return {
      type: 'VISITOR_PASS',
      scanResult: 'COMPLETED',
      pass,
      resident: pass.resident,
      entryLog: latestLog,
      message: 'This pass has already been used and the visitor has exited.',
    }
  }

  return {
    type: 'VISITOR_PASS',
    scanResult: 'INVALID',
    message: 'Invalid pass state.',
  }
}

// GRANT ENTRY
// export const grantEntryService = async (
//   passId: string,
//   guardId: string,
//   estateId: string
// ) => {
//   const pass = await prisma.visitorPass.findUnique({
//     where: { id: passId },
//     include: {
//       resident: {
//         select: {
//           id: true,
//           firstName: true,
//           lastName: true,
//           unitNumber: true,
//           pushToken: true,
//         },
//       },
//     },
//   })

//   if (!pass) throw new AppError('Pass not found', 404)
//   if (pass.estateId !== estateId) throw new AppError('Pass not from this estate', 403)
//   if (pass.status !== 'ACTIVE') throw new AppError('Pass is not active', 400)

//   // Create entry log + mark pass as USED in one transaction
//   const [entryLog] = await prisma.$transaction([
//     prisma.entryLog.create({
//       data: {
//         estateId,
//         guardId,
//         passId: pass.id,
//         visitorName: pass.visitorName,
//         hostName: `${pass.resident.firstName} ${pass.resident.lastName}`,
//         hostUnit: pass.resident.unitNumber,
//         residentId: pass.resident.id,
//         entryMethod: 'QR_CODE',
//         status: 'GRANTED',
//         entryTime: new Date(),
//         isExited: false,
//       },
//     }),
//     prisma.visitorPass.update({
//       where: { id: pass.id },
//       data: { status: 'USED' },
//     }),
//   ])

// // Notify resident
// if (pass.resident.id) {
//   await notifyResidentEntry(
//     pass.resident.id,
//     pass.visitorName,
  
//     new Date(),
//       pass.id,
//   )
// }

//   return entryLog
// }

export const grantEntryService = async (
  passId: string,
  guardId: string,
  estateId: string
) => {
  // Check if this is an emergency passcode first
  const emergencyCode = await prisma.emergencyPasscode.findUnique({
    where: { id: passId },
  })

  if (emergencyCode) {
    // Delegate entirely to useEmergencyCodeService — handles toggle, logging, entry log
    const { useEmergencyCodeService } = await import('./emergency.service')
    return await useEmergencyCodeService(passId, guardId, estateId)
  }

  // Regular visitor pass
  const pass = await prisma.visitorPass.findUnique({
    where: { id: passId },
    include: { resident: true },
  })

  if (!pass) throw new Error('Pass not found')
  if (pass.estateId !== estateId) throw new Error('Pass not from this estate')
  if (pass.status !== 'ACTIVE') throw new Error('Pass is not active')

  const [entryLog] = await prisma.$transaction([
    prisma.entryLog.create({
      data: {
        passId: pass.id,
        residentId: pass.residentId,
        visitorName: pass.visitorName,
        guardId,
        estateId,
        entryTime: new Date(),
        status: 'GRANTED',
        entryMethod: pass.qrData ? 'QR_CODE' : 'PASSCODE',
        isExited: false,
      },
    }),
    prisma.visitorPass.update({
      where: { id: pass.id },
      data: { status: 'USED' },
    }),
  ])

  if (pass.residentId) {
    await notifyResidentEntry(pass.residentId, pass.visitorName, new Date(), pass.id)
  }

  return entryLog
}

// LOG EXIT
export const logExitService = async (
  logId: string,
  guardId: string,
  estateId: string
) => {
  const log = await prisma.entryLog.findUnique({ where: { id: logId } })
  if (!log) throw new AppError('Entry log not found', 404)
  if (log.estateId !== estateId) throw new AppError('Log not from this estate', 403)
  if (log.isExited) throw new AppError('Exit already logged', 400)

  const updated = await prisma.entryLog.update({
    where: { id: logId },
    data: {
      exitTime: new Date(),
      isExited: true,
      status: 'EXITED',
    },
  })

  // TODO: Send push notification to resident
  // "John Doe has left the estate at 5:15 PM"
  // Get resident from the log to notify
const fullLog = await prisma.entryLog.findUnique({
  where: { id: logId },
  select: { residentId: true, visitorName: true , passId: true},
})

if (fullLog?.residentId) {
  await notifyResidentExit(
    fullLog.residentId,
    fullLog.visitorName,
    new Date(),
      fullLog.passId  ??''
  )
}

  return updated
  
}

// GET ACTIVE ENTRIES (visitors still inside)
export const getActiveEntriesService = async (estateId: string) => {
  return await prisma.entryLog.findMany({
    where: {
      estateId,
      isExited: false,
      status: 'GRANTED',
    },
    orderBy: { entryTime: 'desc' },
  })
}

// GET TODAY'S LOGS
export const getTodayLogsService = async (estateId: string) => {
  const startOfDay = new Date()
  startOfDay.setHours(0, 0, 0, 0)

  const endOfDay = new Date()
  endOfDay.setHours(23, 59, 59, 999)

  return await prisma.entryLog.findMany({
    where: {
      estateId,
      verifiedAt: {
        gte: startOfDay,
        lte: endOfDay,
      },
    },
    orderBy: { verifiedAt: 'desc' },
  })
}