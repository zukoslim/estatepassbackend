import { Router } from 'express'
import * as passController from '../controllers/pass.controller'
import { authenticate, authorize } from '../middleware/auth'

const router = Router()

router.use(authenticate)

// Resident routes
router.post('/generate', authorize('RESIDENT'), passController.generatePass)
router.get('/', authorize('RESIDENT'), passController.listMyPasses)
router.get('/:id', authorize('RESIDENT'), passController.getPass)
router.delete('/:id/revoke', authorize('RESIDENT'), passController.revokePass)

// Guard routes
router.post('/verify', authorize('GUARD', 'ADMIN'), passController.verifyPass)
router.post('/:id/grant-entry', authorize('GUARD', 'ADMIN'), passController.grantEntry)
router.post('/logs/:logId/exit', authorize('GUARD', 'ADMIN'), passController.logExit)
router.get('/active-entries', authorize('GUARD', 'ADMIN'), passController.getActiveEntries)
router.get('/logs/today', authorize('GUARD', 'ADMIN'), passController.getTodayLogs)
// Add BEFORE router.get('/:id', ...)
router.get('/resident-profile/:residentId', authorize('GUARD', 'ADMIN'), passController.getResidentProfile)

router.get('/:id', authorize('RESIDENT'), passController.getPass)
export default router