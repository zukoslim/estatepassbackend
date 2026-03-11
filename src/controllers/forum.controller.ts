import { Request, Response, NextFunction } from 'express'
import * as forumService from '../services/forum.service'
import { successResponse, errorResponse } from '../utils/helpers'

export const createPost = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { title, description, category, location, photoUrl, isAnonymous } = req.body
    if (!title || !description || !category) {
      return errorResponse(res, 'Title, description and category are required', 400)
    }
    const authorId = req.user!.userId
    const estateId = req.user!.estateId!
    const post = await forumService.createPostService(authorId, estateId, {
      title, description, category, location, photoUrl, isAnonymous,
    })
    return successResponse(res, 'Post created', post, 201)
  } catch (error) {
    next(error)
  }
}

export const listPosts = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const estateId = req.user!.estateId!
    const { status, category } = req.query
    const posts = await forumService.listPostsService(estateId, {
      status: status as string,
      category: category as string,
    })
    return successResponse(res, 'Posts retrieved', posts)
  } catch (error) {
    next(error)
  }
}

export const getPost = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const postId = req.params.id as string
    const estateId = req.user!.estateId!
    const post = await forumService.getPostService(postId, estateId)
    return successResponse(res, 'Post retrieved', post)
  } catch (error) {
    next(error)
  }
}

export const replyToPost = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const postId = req.params.id as string
    const { content } = req.body
    if (!content) return errorResponse(res, 'Reply content is required', 400)
    const authorId = req.user!.userId
    const estateId = req.user!.estateId!
    const reply = await forumService.replyToPostService(
      postId, authorId, estateId, content
    )
    return successResponse(res, 'Reply added', reply, 201)
  } catch (error) {
    next(error)
  }
}

export const updatePostStatus = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const postId = req.params.id as string
    const { status } = req.body
    if (!status) return errorResponse(res, 'Status is required', 400)
    const estateId = req.user!.estateId!
    const post = await forumService.updatePostStatusService(postId, estateId, status)
    return successResponse(res, 'Post status updated', post)
  } catch (error) {
    next(error)
  }
}

export const likePost = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const postId = req.params.id as string
    const estateId = req.user!.estateId!
    const post = await forumService.likePostService(postId, estateId)
    return successResponse(res, 'Post liked', post)
  } catch (error) {
    next(error)
  }
}

export const myPosts = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const authorId = req.user!.userId
    const posts = await forumService.myPostsService(authorId)
    return successResponse(res, 'My posts retrieved', posts)
  } catch (error) {
    next(error)
  }
}

export const deletePost = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const postId = req.params.id as string
    const authorId = req.user!.userId
    const result = await forumService.deletePostService(postId, authorId)
    return successResponse(res, result.message)
  } catch (error) {
    next(error)
  }
}