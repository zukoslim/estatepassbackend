import crypto from 'crypto'
import { env } from '../config/env'

const ALGORITHM = 'aes-256-cbc'
const KEY = Buffer.from(env.ENCRYPTION_KEY.padEnd(32).slice(0, 32))

// Encrypt data (for QR codes)
export const encrypt = (text: string): string => {
  const iv = crypto.randomBytes(16)
  const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv)
  let encrypted = cipher.update(text, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  return `${iv.toString('hex')}:${encrypted}`
}

// Decrypt data (for QR verification)
export const decrypt = (encryptedText: string): string => {
  const [ivHex, encrypted] = encryptedText.split(':')
  const iv = Buffer.from(ivHex, 'hex')
  const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv)
  let decrypted = decipher.update(encrypted, 'hex', 'utf8')
  decrypted += decipher.final('utf8')
  return decrypted
}

// Generate 6-digit passcode
export const generatePasscode = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

// Generate temp password (8 char alphanumeric)
export const generateTempPassword = (): string => {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'
  let password = ''
  for (let i = 0; i < 8; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return password
}

// Hash a value (for tokens)
export const hashToken = (token: string): string => {
  return crypto.createHash('sha256').update(token).digest('hex')
}