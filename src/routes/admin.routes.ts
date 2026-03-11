import { Router } from 'express'
import * as adminController from '../controllers/admin.controller'
import { authenticate, authorize } from '../middleware/auth'

const router = Router()

router.use(authenticate)
router.use(authorize('ADMIN'))

router.get('/dashboard', adminController.getDashboard)
router.post('/guards', adminController.createGuard)
router.get('/guards', adminController.listGuards)
router.post('/residents', adminController.createResident)
router.get('/residents', adminController.listResidents)
router.put('/users/:id/suspend', adminController.suspendUser)
router.put('/users/:id/activate', adminController.activateUser)

export default router