import prisma from "../../db.js";

export const findDiscussions = async ({ page = 1, limit = 20, sort = "newest" } = {}) => {
  const orderBy =
    sort === "oldest"
      ? { createdAt: "asc" }
      : sort === "mostLiked"
        ? undefined
        : { createdAt: "desc" };
  const rows = await prisma.discussion.findMany({
    select: {
      id: true,
      title: true,
      content: true,
      tag: true,
      createdAt: true,
      user: {
        select: {
          name: true,
          profile: { select: { displayName: true } },
        },
      },
      _count: { select: { comments: true, likes: true } },
    },
    orderBy: orderBy || { createdAt: "desc" },
    skip: (page - 1) * limit,
    take: limit,
  });
  const total = await prisma.discussion.count();
  return { rows, total, page, limit };
};

export const createDiscussion = async ({ userId, title, content, tag }) => {
  return await prisma.discussion.create({
    data: { userId, title, content, tag: tag || null },
    select: { id: true, title: true, content: true, tag: true, createdAt: true, userId: true },
  });
};

export const findDiscussionById = async (id) => {
  return await prisma.discussion.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true, profile: { select: { displayName: true } } } },
      comments: {
        include: {
          user: { select: { id: true, name: true, profile: { select: { displayName: true } } } },
          replies: {
            include: { user: { select: { id: true, name: true, profile: { select: { displayName: true } } } } },
            orderBy: { createdAt: "asc" },
          },
        },
        orderBy: { createdAt: "asc" },
      },
      _count: { select: { likes: true } },
    },
  });
};

export const updateDiscussion = async (id, data) => {
  return await prisma.discussion.update({
    where: { id },
    data,
    select: { id: true, title: true, content: true, tag: true, updatedAt: true },
  });
};

export const deleteDiscussion = async (id) => {
  return await prisma.discussion.delete({ where: { id } });
};

export const createComment = async ({ discussionId, userId, content }) => {
  return await prisma.comment.create({
    data: { discussionId, userId, content },
    select: { id: true, content: true, createdAt: true, userId: true },
  });
};

export const createReply = async ({ commentId, userId, content }) => {
  return await prisma.reply.create({
    data: { commentId, userId, content },
    select: { id: true, content: true, createdAt: true, userId: true },
  });
};

export const likeDiscussion = async (discussionId, userId) => {
  return await prisma.discussionLike.create({ data: { discussionId, userId } });
};

export const unlikeDiscussion = async (discussionId, userId) => {
  return await prisma.discussionLike.delete({ where: { discussionId_userId: { discussionId, userId } } });
};

export const findLike = async (discussionId, userId) => {
  return await prisma.discussionLike.findUnique({ where: { discussionId_userId: { discussionId, userId } } });
};
