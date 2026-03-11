import { Router } from 'express'
import * as superAdminController from '../controllers/superadmin.comtroller'
import { authenticate, authorize } from '../middleware/auth'

const router = Router()

// All superadmin routes require authentication + SUPERADMIN role
router.use(authenticate)
router.use(authorize('SUPERADMIN'))

router.post('/estates', superAdminController.createEstate)
router.get('/estates', superAdminController.listEstates)
router.post('/estates/:id/cso', superAdminController.createCSO)
router.post('/admins', superAdminController.createSuperAdmin)
router.get('/admins', superAdminController.listSuperAdmins)
router.get('/estates/:id', superAdminController.getEstate)

export default router