import prisma from '../config/database'
import { AppError } from '../middleware/errorHandler'

// CREATE POST
export const createPostService = async (
  authorId: string,
  estateId: string,
  data: {
    title: string
    description: string
    category: string
    location?: string
    photoUrl?: string
    isAnonymous?: boolean
  }
) => {
  const post = await prisma.forumPost.create({
    data: {
      authorId,
      estateId,
      title: data.title,
      description: data.description,
      category: data.category as any,
      location: data.location,
      photoUrl: data.photoUrl,
      isAnonymous: data.isAnonymous || false,
      status: 'OPEN',
    },
    include: {
      author: {
        select: {
          firstName: true,
          lastName: true,
          unitNumber: true,
          blockNumber: true,
        },
      },
    },
  })

  return post
}

// LIST ALL POSTS IN ESTATE
export const listPostsService = async (
  estateId: string,
  filters?: {
    status?: string
    category?: string
  }
) => {
  const where: any = { estateId }

  if (filters?.status) where.status = filters.status
  if (filters?.category) where.category = filters.category

  const posts = await prisma.forumPost.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      author: {
        select: {
          firstName: true,
          lastName: true,
          unitNumber: true,
          blockNumber: true,
        },
      },
      replies: {
        orderBy: { createdAt: 'asc' },
        include: {
          author: {
            select: {
              firstName: true,
              lastName: true,
              role: true,
            },
          },
        },
      },
      _count: {
        select: { replies: true },
      },
    },
  })

  // Hide author details for anonymous posts
  return posts.map(post => ({
    ...post,
    author: post.isAnonymous
      ? { firstName: 'Anonymous', lastName: '', unitNumber: null, blockNumber: null }
      : post.author,
  }))
}

// GET SINGLE POST
export const getPostService = async (postId: string, estateId: string) => {
  const post = await prisma.forumPost.findUnique({
    where: { id: postId },
    include: {
      author: {
        select: {
          firstName: true,
          lastName: true,
          unitNumber: true,
          blockNumber: true,
          role: true,
        },
      },
      replies: {
        orderBy: { createdAt: 'asc' },
        include: {
          author: {
            select: {
              firstName: true,
              lastName: true,
              role: true,
            },
          },
        },
      },
    },
  })

  if (!post) throw new AppError('Post not found', 404)
  if (post.estateId !== estateId) {
    throw new AppError('Post not from this estate', 403)
  }

  return {
    ...post,
    author: post.isAnonymous
      ? { firstName: 'Anonymous', lastName: '', unitNumber: null, blockNumber: null, role: null }
      : post.author,
  }
}

// REPLY TO POST
export const replyToPostService = async (
  postId: string,
  authorId: string,
  estateId: string,
  content: string
) => {
  const post = await prisma.forumPost.findUnique({ where: { id: postId } })
  if (!post) throw new AppError('Post not found', 404)
  if (post.estateId !== estateId) {
    throw new AppError('Post not from this estate', 403)
  }
  if (post.status === 'CLOSED') {
    throw new AppError('This post is closed and cannot receive replies', 400)
  }

  const reply = await prisma.forumReply.create({
    data: {
      postId,
      authorId,
      content,
    },
    include: {
      author: {
        select: {
          firstName: true,
          lastName: true,
          role: true,
        },
      },
    },
  })

  return reply
}

// UPDATE POST STATUS (CSO/Guard only)
export const updatePostStatusService = async (
  postId: string,
  estateId: string,
  status: string
) => {
  const post = await prisma.forumPost.findUnique({ where: { id: postId } })
  if (!post) throw new AppError('Post not found', 404)
  if (post.estateId !== estateId) {
    throw new AppError('Post not from this estate', 403)
  }

  return await prisma.forumPost.update({
    where: { id: postId },
    data: { status: status as any },
  })
}

// LIKE POST
export const likePostService = async (postId: string, estateId: string) => {
  const post = await prisma.forumPost.findUnique({ where: { id: postId } })
  if (!post) throw new AppError('Post not found', 404)
  if (post.estateId !== estateId) {
    throw new AppError('Post not from this estate', 403)
  }

  return await prisma.forumPost.update({
    where: { id: postId },
    data: { likesCount: { increment: 1 } },
  })
}

// MY POSTS (resident views their own posts)
export const myPostsService = async (authorId: string) => {
  return await prisma.forumPost.findMany({
    where: { authorId },
    orderBy: { createdAt: 'desc' },
    include: {
      _count: { select: { replies: true } },
    },
  })
}

// DELETE POST (only author can delete, only if OPEN)
export const deletePostService = async (
  postId: string,
  authorId: string
) => {
  const post = await prisma.forumPost.findUnique({ where: { id: postId } })
  if (!post) throw new AppError('Post not found', 404)
  if (post.authorId !== authorId) {
    throw new AppError('You can only delete your own posts', 403)
  }
  if (post.status !== 'OPEN') {
    throw new AppError('You can only delete open posts', 400)
  }

  await prisma.forumPost.delete({ where: { id: postId } })
  return { message: 'Post deleted successfully' }
}