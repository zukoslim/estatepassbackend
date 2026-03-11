import { Router } from 'express'
import * as panicController from '../controllers/panic.controller'
import { authenticate, authorize } from '../middleware/auth'

const router = Router()

router.use(authenticate)

// Resident triggers panic
router.post('/', authorize('RESIDENT'), panicController.triggerPanic)

// Guards + CSO manage alerts
router.get(
  '/alerts',
  authorize('GUARD', 'ADMIN'),
  panicController.listAlerts
)
router.put(
  '/alerts/:id/acknowledge',
  authorize('GUARD', 'ADMIN'),
  panicController.acknowledgeAlert
)
router.put(
  '/alerts/:id/resolve',
  authorize('GUARD', 'ADMIN'),
  panicController.resolveAlert
)
router.put(
  '/alerts/:id/false-alarm',
  authorize('GUARD', 'ADMIN'),
  panicController.falseAlarm
)

export default router