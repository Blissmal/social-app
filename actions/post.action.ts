"use server";

import { prisma } from "@/lib/prisma";
import { getDbUserId } from "./user.action";
import { revalidatePath } from "next/cache";

export interface CreatePostInput {
  content?: string;
  image?: string;
  videoUrl?: string;
  mediaAspect?: string;
  visibility?: "PUBLIC" | "FOLLOWERS" | "PRIVATE";
  tags?: string[];
  poll?: {
    question: string;
    options: string[];
    expiresHours?: number;
  };
}

export const createPost = async (
  contentOrInput: string | CreatePostInput,
  legacyImage?: string
) => {
  try {
    const userId = await getDbUserId();
    if (!userId) return { success: false, error: "Unauthorized" };

    const input: CreatePostInput =
      typeof contentOrInput === "string"
        ? { content: contentOrInput, image: legacyImage }
        : contentOrInput;

    const cleanTags = Array.from(
      new Set(
        (input.tags ?? [])
          .map((t) => t.trim().replace(/^#/, "").toLowerCase())
          .filter(Boolean)
      )
    ).slice(0, 8);

    const pollOptions = (input.poll?.options ?? [])
      .map((o) => o.trim())
      .filter(Boolean);

    const post = await prisma.post.create({
      data: {
        content: input.content?.trim() || null,
        image: input.image || null,
        videoUrl: input.videoUrl || null,
        mediaAspect: input.mediaAspect || null,
        visibility: input.visibility || "PUBLIC",
        tags: cleanTags,
        authorId: userId,
        ...(input.poll && input.poll.question.trim() && pollOptions.length >= 2
          ? {
              poll: {
                create: {
                  question: input.poll.question.trim(),
                  expiresAt: input.poll.expiresHours
                    ? new Date(
                        Date.now() + input.poll.expiresHours * 60 * 60 * 1000
                      )
                    : null,
                  options: {
                    create: pollOptions.map((text) => ({ text })),
                  },
                },
              },
            }
          : {}),
      },
    });

    revalidatePath("/");
    return { success: true, post };
  } catch (error) {
    console.log("Failed to create post", error);
    return { success: false, error: "Failed to create post" };
  }
};

export const getPosts = async () => {
  try {
    const currentUserId = await getDbUserId();

    const posts = await prisma.post.findMany({
      where: currentUserId
        ? {
            OR: [
              { visibility: "PUBLIC" },
              { visibility: "FOLLOWERS" },
              { authorId: currentUserId },
            ],
          }
        : { visibility: "PUBLIC" },
      orderBy: {
        createdAt: "desc",
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            image: true,
            username: true,
          },
        },
        comments: {
          where: { parentId: null },
          include: {
            author: {
              select: {
                id: true,
                username: true,
                image: true,
                name: true,
              },
            },
            likes: { select: { userId: true } },
            replies: {
              include: {
                author: {
                  select: { id: true, username: true, image: true, name: true },
                },
                likes: { select: { userId: true } },
                replies: {
                  include: {
                    author: {
                      select: { id: true, username: true, image: true, name: true },
                    },
                    likes: { select: { userId: true } },
                  },
                  orderBy: { createdAt: "asc" },
                },
              },
              orderBy: { createdAt: "asc" },
            },
          },
          orderBy: {
            createdAt: "asc",
          },
        },
        likes: {
          select: {
            userId: true,
          },
        },
        bookmarks: {
          select: {
            userId: true,
          },
        },
        poll: {
          include: {
            options: {
              include: {
                _count: { select: { votes: true } },
              },
            },
            votes: {
              select: { userId: true, optionId: true },
            },
          },
        },
        _count: {
          select: {
            likes: true,
            comments: true,
            bookmarks: true,
          },
        },
      },
    });

    return posts;
  } catch (error) {
    console.log("Error in getPosts", error);
    throw new Error("Failed to fetch posts");
  }
};

export async function toggleLike(postId: string) {
  try {
    const userId = await getDbUserId();
    if (!userId) return;

    const existingLike = await prisma.like.findUnique({
      where: { userId_postId: { userId, postId } },
    });

    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: { authorId: true },
    });

    if (!post) throw new Error("Post not found");

    if (existingLike) {
      await prisma.like.delete({
        where: { userId_postId: { userId, postId } },
      });
    } else {
      await prisma.$transaction([
        prisma.like.create({
          data: { userId, postId },
        }),
        ...(post.authorId !== userId
          ? [
              prisma.notification.create({
                data: {
                  type: "LIKE",
                  userId: post.authorId,
                  creatorId: userId,
                  postId,
                },
              }),
            ]
          : []),
      ]);
    }

    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to toggle like:", error);
    return { success: false, error: "Failed to toggle like" };
  }
}

export async function toggleBookmark(postId: string) {
  try {
    const userId = await getDbUserId();
    if (!userId) return { success: false, error: "Unauthorized" };

    const existing = await prisma.bookmark.findUnique({
      where: { postId_userId: { postId, userId } },
    });

    if (existing) {
      await prisma.bookmark.delete({
        where: { postId_userId: { postId, userId } },
      });
    } else {
      await prisma.bookmark.create({
        data: { postId, userId },
      });
    }

    revalidatePath("/");
    return { success: true, bookmarked: !existing };
  } catch (error) {
    console.error("Failed to toggle bookmark:", error);
    return { success: false, error: "Failed to bookmark" };
  }
}

export async function votePoll(pollId: string, optionId: string) {
  try {
    const userId = await getDbUserId();
    if (!userId) return { success: false, error: "Unauthorized" };

    const poll = await prisma.poll.findUnique({
      where: { id: pollId },
      select: { expiresAt: true },
    });
    if (!poll) return { success: false, error: "Poll not found" };
    if (poll.expiresAt && new Date(poll.expiresAt) < new Date()) {
      return { success: false, error: "This poll has ended" };
    }

    await prisma.pollVote.upsert({
      where: { pollId_userId: { pollId, userId } },
      update: { optionId },
      create: { pollId, optionId, userId },
    });

    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to vote:", error);
    return { success: false, error: "Failed to record vote" };
  }
}

export async function createComment(
  postId: string,
  content: string,
  parentId?: string
) {
  try {
    const userId = await getDbUserId();
    if (!userId) return { success: false, error: "Unauthorized" };
    if (!content.trim()) throw new Error("Content is required");

    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: { authorId: true },
    });
    if (!post) throw new Error("Post not found");

    const [comment] = await prisma.$transaction(async (tx) => {
      const newComment = await tx.comment.create({
        data: {
          content: content.trim(),
          authorId: userId,
          postId,
          parentId: parentId || null,
        },
        include: {
          author: {
            select: { id: true, username: true, image: true, name: true },
          },
          likes: { select: { userId: true } },
        },
      });

      if (post.authorId !== userId) {
        await tx.notification.create({
          data: {
            type: "COMMENT",
            userId: post.authorId,
            creatorId: userId,
            postId,
            commentId: newComment.id,
          },
        });
      }

      return [newComment];
    });

    revalidatePath("/");
    return { success: true, comment };
  } catch (error) {
    console.error("Failed to create comment:", error);
    return { success: false, error: "Failed to create comment" };
  }
}

export async function toggleCommentLike(commentId: string) {
  try {
    const userId = await getDbUserId();
    if (!userId) return { success: false, error: "Unauthorized" };

    const existing = await prisma.commentLike.findUnique({
      where: { commentId_userId: { commentId, userId } },
    });

    if (existing) {
      await prisma.commentLike.delete({
        where: { commentId_userId: { commentId, userId } },
      });
    } else {
      await prisma.commentLike.create({
        data: { commentId, userId },
      });
    }

    revalidatePath("/");
    return { success: true, liked: !existing };
  } catch (error) {
    console.error("Failed to toggle comment like:", error);
    return { success: false, error: "Failed to like comment" };
  }
}

export async function deletePost(postId: string) {
  try {
    const userId = await getDbUserId();

    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: { authorId: true },
    });

    if (!post) throw new Error("Post not found");
    if (post.authorId !== userId)
      throw new Error("Unauthorized - no delete permission");

    await prisma.post.delete({
      where: { id: postId },
    });

    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to delete post:", error);
    return { success: false, error: "Failed to delete post" };
  }
}
