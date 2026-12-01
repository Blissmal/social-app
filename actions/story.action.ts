"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getDbUserId } from "./user.action";

export async function getActiveStories() {
  const viewerId = await getDbUserId();
  const now = new Date();

  const stories = await prisma.story.findMany({
    where: { expiresAt: { gt: now } },
    orderBy: { createdAt: "asc" },
    include: {
      user: {
        select: { id: true, name: true, username: true, image: true },
      },
      views: {
        select: { userId: true },
      },
    },
  });

  const grouped = new Map<
    string,
    {
      user: { id: string; name: string | null; username: string; image: string | null };
      hasUnviewed: boolean;
      stories: Array<{
        id: string;
        mediaUrl: string | null;
        mediaType: string;
        caption: string | null;
        bgColor: string | null;
        createdAt: Date;
        expiresAt: Date;
        viewCount: number;
        viewedByMe: boolean;
      }>;
    }
  >();

  for (const s of stories) {
    const viewedByMe = viewerId
      ? s.views.some((v) => v.userId === viewerId)
      : false;
    const item = {
      id: s.id,
      mediaUrl: s.mediaUrl,
      mediaType: s.mediaType,
      caption: s.caption,
      bgColor: s.bgColor,
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
      viewCount: s.views.length,
      viewedByMe,
    };

    const existing = grouped.get(s.userId);
    if (existing) {
      existing.stories.push(item);
      if (!viewedByMe) existing.hasUnviewed = true;
    } else {
      grouped.set(s.userId, {
        user: s.user,
        hasUnviewed: !viewedByMe,
        stories: [item],
      });
    }
  }

  return Array.from(grouped.values());
}

export async function createStory(input: {
  mediaUrl?: string;
  mediaType: "IMAGE" | "VIDEO" | "TEXT";
  caption?: string;
  bgColor?: string;
}) {
  const userId = await getDbUserId();
  if (!userId) return { success: false, error: "Unauthorized" };

  if (input.mediaType !== "TEXT" && !input.mediaUrl) {
    return { success: false, error: "Media URL is required" };
  }
  if (input.mediaType === "TEXT" && !input.caption?.trim()) {
    return { success: false, error: "Caption is required for text status" };
  }

  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const story = await prisma.story.create({
    data: {
      userId,
      mediaUrl: input.mediaUrl || null,
      mediaType: input.mediaType,
      caption: input.caption?.trim() || null,
      bgColor: input.bgColor || "#1f2937",
      expiresAt,
    },
  });

  revalidatePath("/");
  return { success: true, story };
}

export async function markStoryViewed(storyId: string) {
  const userId = await getDbUserId();
  if (!userId) return;

  await prisma.storyView.upsert({
    where: { storyId_userId: { storyId, userId } },
    update: { viewedAt: new Date() },
    create: { storyId, userId },
  });
}

export async function deleteStory(storyId: string) {
  const userId = await getDbUserId();
  if (!userId) return { success: false, error: "Unauthorized" };

  const story = await prisma.story.findUnique({
    where: { id: storyId },
    select: { userId: true },
  });
  if (!story || story.userId !== userId) {
    return { success: false, error: "Forbidden" };
  }

  await prisma.story.delete({ where: { id: storyId } });
  revalidatePath("/");
  return { success: true };
}
