import { Expo, ExpoPushMessage } from 'expo-server-sdk'
import prisma from '../config/database'
import logger from '../utils/logger'

const expo = new Expo()

export const sendPushNotification = async (
  pushToken: string,
  title: string,
  body: string,
  data?: Record<string, any>
) => {
  if (!pushToken || !Expo.isExpoPushToken(pushToken)) {
    logger.warn(`Invalid push token: ${pushToken}`)
    return
  }

  const message: ExpoPushMessage = {
    to: pushToken,
    sound: 'default',
    title,
    body,
    data: data || {},
  }

  try {
    const chunks = expo.chunkPushNotifications([message])
    for (const chunk of chunks) {
      const receipts = await expo.sendPushNotificationsAsync(chunk)
      logger.info(`Push notification sent: ${JSON.stringify(receipts)}`)
    }
  } catch (error) {
    logger.error(`Push notification failed: ${error}`)
    // Never throw — notification failure should never block the main action
  }
}

export const notifyResidentEntry = async (
  residentId: string,
  visitorName: string,
  entryTime: Date,
    passId: string  // ← add this
) => {
  const resident = await prisma.user.findUnique({
    where: { id: residentId },
    select: { pushToken: true, firstName: true },
  })

  if (!resident?.pushToken) return

  const timeStr = entryTime.toLocaleTimeString('en-NG', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })

  await sendPushNotification(
    resident.pushToken,
    '🔔 Visitor Arrived',
    `${visitorName} has entered the estate at ${timeStr}`,
    {
      type: 'VISITOR_ENTRY',
      visitorName,
          passId,   
      entryTime: entryTime.toISOString(),
      
    }
  )
}

export const notifyResidentExit = async (
  residentId: string,
  visitorName: string,
  exitTime: Date,
   passId: string   // ← 
) => {
  const resident = await prisma.user.findUnique({
    where: { id: residentId },
    select: { pushToken: true },
  })

  if (!resident?.pushToken) return

  const timeStr = exitTime.toLocaleTimeString('en-NG', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })

  await sendPushNotification(
    resident.pushToken,
    '👋 Visitor Left',
    `${visitorName} has left the estate at ${timeStr}`,
    {
      type: 'VISITOR_EXIT',
      visitorName,
        passId,          // ← add this
      exitTime: exitTime.toISOString(),
    }
  )
}

export const notifyResidentEmergencyCodeUsed = async (
  residentId: string,
  entryTime: Date
) => {
  const resident = await prisma.user.findUnique({
    where: { id: residentId },
    select: { pushToken: true },
  })

  if (!resident?.pushToken) return

  const timeStr = entryTime.toLocaleTimeString('en-NG', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })

  await sendPushNotification(
    resident.pushToken,
    '🔐 Emergency Code Used',
    `Your emergency code was used to grant access at ${timeStr}`,
    {
      type: 'EMERGENCY_CODE_USED',
      entryTime: entryTime.toISOString(),
    }
  )
}