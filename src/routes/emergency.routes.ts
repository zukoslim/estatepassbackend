import { Router } from 'express'
import * as emergencyController from '../controllers/emergency.controller'
import { authenticate, authorize } from '../middleware/auth'

const router = Router()

router.use(authenticate)
router.use(authorize('RESIDENT'))

router.post('/generate', emergencyController.generateEmergencyCode)
router.get('/codes', emergencyController.listEmergencyCodes)
router.delete('/:id/revoke', emergencyController.revokeEmergencyCode)
router.get('/:id/logs', emergencyController.getEmergencyCodeLogs)  // ← n

export default router