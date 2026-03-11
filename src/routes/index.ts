import { Router } from 'express'
import authRoutes from './auth.routes'
import superAdminRoutes from './superadmin.routes'
import adminRoutes from './admin.routes'
import passRoutes from './pass.routes'
import emergencyRoutes from './emergency.routes'
import panicRoutes from './panic.routes'
import forumRoutes from './forum.routes'

const router = Router()

router.use('/auth', authRoutes)
router.use('/superadmin', superAdminRoutes)
router.use('/admin', adminRoutes)
router.use('/passes', passRoutes)
router.use('/emergency', emergencyRoutes)
router.use('/panic', panicRoutes)
router.use('/forum', forumRoutes)


export default router