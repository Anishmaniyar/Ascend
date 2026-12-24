import AppError from "../../utils/AppError.js";
import * as DiscussionRepository from "./discussion.repository.js";
import prisma from "../../db.js";

const toDTO = (d) => ({
  id: d.id,
  title: d.title,
  snippet:
    d.content.length > 140 ? `${d.content.slice(0, 140)}…` : d.content,
  tag: d.tag,
  replies: d._count.comments,
  likes: d._count.likes,
  author: d.user.profile?.displayName || d.user.name,
  createdAt: d.createdAt,
});

export const listDiscussionsService = async (params = {}) => {
  const { rows, total, page, limit } = await DiscussionRepository.findDiscussions(params);
  return {
    items: rows.map(toDTO),
    total,
    page,
    limit,
  };
};

export const createDiscussionService = async (userId, data) => {
  const row = await DiscussionRepository.createDiscussion({
    userId,
    title: data.title,
    content: data.content,
    tag: data.tag,
  });
  return {
    id: row.id,
    title: row.title,
    snippet:
      row.content.length > 140
        ? `${row.content.slice(0, 140)}…`
        : row.content,
    tag: row.tag,
    replies: 0,
    likes: 0,
    createdAt: row.createdAt,
  };
};

export const getDiscussionService = async (id, userId = null) => {
  const d = await DiscussionRepository.findDiscussionById(id);
  if (!d) throw new AppError("Discussion not found", 404);
  let likedByMe = false;
  if (userId) {
    const like = await DiscussionRepository.findLike(id, userId);
    likedByMe = !!like;
  }
  return {
    id: d.id,
    title: d.title,
    content: d.content,
    tag: d.tag,
    author: d.user.profile?.displayName || d.user.name,
    authorId: d.user.id,
    likes: d._count.likes,
    likedByMe,
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
    comments: (d.comments || []).map((c) => ({
      id: c.id,
      content: c.content,
      author: c.user.profile?.displayName || c.user.name,
      authorId: c.user.id,
      createdAt: c.createdAt,
      replies: (c.replies || []).map((r) => ({
        id: r.id,
        content: r.content,
        author: r.user.profile?.displayName || r.user.name,
        authorId: r.user.id,
        createdAt: r.createdAt,
      })),
    })),
  };
};

export const updateDiscussionService = async (id, userId, data, isAdmin = false) => {
  const d = await DiscussionRepository.findDiscussionById(id);
  if (!d) throw new AppError("Discussion not found", 404);
  if (!isAdmin && d.userId !== userId) throw new AppError("Not authorized", 403);
  const updated = await DiscussionRepository.updateDiscussion(id, data);
  return updated;
};

export const deleteDiscussionService = async (id, userId, isAdmin = false) => {
  const d = await DiscussionRepository.findDiscussionById(id);
  if (!d) throw new AppError("Discussion not found", 404);
  if (!isAdmin && d.userId !== userId) throw new AppError("Not authorized", 403);
  await DiscussionRepository.deleteDiscussion(id);
  return { deleted: true };
};

export const createCommentService = async (discussionId, userId, content) => {
  if (!content || typeof content !== "string" || content.trim().length < 1) {
    throw new AppError("Comment content is required", 400);
  }
  if (content.trim().length > 2000) {
    throw new AppError("Comment cannot exceed 2000 characters", 400);
  }
  const d = await DiscussionRepository.findDiscussionById(discussionId);
  if (!d) throw new AppError("Discussion not found", 404);
  const c = await DiscussionRepository.createComment({ discussionId, userId, content: content.trim() });
  return c;
};

export const createReplyService = async (commentId, userId, content) => {
  if (!content || typeof content !== "string" || content.trim().length < 1) {
    throw new AppError("Reply content is required", 400);
  }
  if (content.trim().length > 2000) {
    throw new AppError("Reply cannot exceed 2000 characters", 400);
  }
  const comment = await prisma.comment.findUnique({ where: { id: commentId } });
  if (!comment) throw new AppError("Comment not found", 404);
  const reply = await DiscussionRepository.createReply({ commentId, userId, content: content.trim() });
  return reply;
};

export const likeDiscussionService = async (discussionId, userId) => {
  const d = await DiscussionRepository.findDiscussionById(discussionId);
  if (!d) throw new AppError("Discussion not found", 404);
  const existing = await DiscussionRepository.findLike(discussionId, userId);
  if (existing) throw new AppError("Already liked", 409);
  try {
    await DiscussionRepository.likeDiscussion(discussionId, userId);
  } catch (err) {
    if (err.code === "P2002") {
      throw new AppError("Already liked", 409);
    }
    throw err;
  }
  return { liked: true };
};

export const unlikeDiscussionService = async (discussionId, userId) => {
  const existing = await DiscussionRepository.findLike(discussionId, userId);
  if (!existing) throw new AppError("Not liked", 404);
  await DiscussionRepository.unlikeDiscussion(discussionId, userId);
  return { liked: false };
};