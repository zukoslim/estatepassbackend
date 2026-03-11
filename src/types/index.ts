import { UserRole } from '../generated/prisma/client'

export interface JwtPayload {
  userId: string
  estateId: string | null
  role: UserRole
  email: string
}

export interface AuthRequest extends Request {
  user?: JwtPayload
}

// Re-export for convenience
export { UserRole }