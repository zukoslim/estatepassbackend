import { Router } from 'express'
import * as forumController from '../controllers/forum.controller'
import { authenticate, authorize } from '../middleware/auth'

const router = Router()

router.use(authenticate)

// All roles can view posts
router.get('/', forumController.listPosts)
router.get('/my-posts', authorize('RESIDENT'), forumController.myPosts)
router.get('/:id', forumController.getPost)

// Residents create + like + delete
router.post(
  '/',
  authorize('RESIDENT'),
  forumController.createPost
)
router.post(
  '/:id/like',
  authorize('RESIDENT'),
  forumController.likePost
)
router.delete(
  '/:id',
  authorize('RESIDENT'),
  forumController.deletePost
)

// All roles can reply
router.post('/:id/reply', forumController.replyToPost)

// CSO + Guard can update post status
router.put(
  '/:id/status',
  authorize('ADMIN', 'GUARD'),
  forumController.updatePostStatus
)

export default router