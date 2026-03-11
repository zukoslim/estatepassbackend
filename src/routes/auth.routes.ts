import { Router } from 'express'
import * as authController from '../controllers/auth.controller'
import { authenticate } from '../middleware/auth'

const router = Router()

// Public routes
router.post('/login', authController.login)
router.post('/refresh-token', authController.refreshToken)

// Protected routes
router.post('/change-password', authenticate, authController.changePassword)
router.post('/logout', authenticate, authController.logout)
router.post('/push-token', authenticate, authController.savePushToken)

export default router