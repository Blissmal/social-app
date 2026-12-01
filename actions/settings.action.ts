"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getDbUserId } from "./user.action";

export interface UserRules {
  allowComments: boolean;
  allowMessagesFrom: "everyone" | "followers";
  showOnlineStatus: boolean;
  defaultVisibility: "PUBLIC" | "FOLLOWERS" | "PRIVATE";
  customRules: string;
}

const DEFAULT_RULES: UserRules = {
  allowComments: true,
  allowMessagesFrom: "everyone",
  showOnlineStatus: true,
  defaultVisibility: "PUBLIC",
  customRules: "",
};

export async function getMySettingsData() {
  const userId = await getDbUserId();
  if (!userId) return null;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      username: true,
      email: true,
      bio: true,
      location: true,
      website: true,
      image: true,
      coverImage: true,
      usernameUpdatedAt: true,
      rules: true,
      createdAt: true,
    },
  });

  if (!user) return null;

  const postHistory = await prisma.post.findMany({
    where: { authorId: userId },
    orderBy: { createdAt: "desc" },
    take: 30,
    include: {
      _count: {
        select: { likes: true, comments: true, bookmarks: true },
      },
      poll: {
        include: {
          options: {
            include: { _count: { select: { votes: true } } },
          },
        },
      },
    },
  });

  const savedBookmarks = await prisma.bookmark.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 20,
    include: {
      post: {
        include: {
          author: {
            select: { id: true, name: true, username: true, image: true },
          },
          _count: { select: { likes: true, comments: true } },
        },
      },
    },
  });

  const parsedRules: UserRules = {
    ...DEFAULT_RULES,
    ...((user.rules as Partial<UserRules> | null) ?? {}),
  };

  return {
    user: {
      ...user,
      rules: parsedRules,
    },
    postHistory,
    savedPosts: savedBookmarks.map((b) => b.post),
  };
}

export async function updateProfileSettings(input: {
  name: string;
  bio: string;
  location: string;
  website: string;
  image?: string;
  coverImage?: string;
}) {
  const userId = await getDbUserId();
  if (!userId) return { success: false, error: "Unauthorized" };

  try {
    await prisma.user.update({
      where: { id: userId },
      data: {
        name: input.name.trim(),
        bio: input.bio.trim(),
        location: input.location.trim(),
        website: input.website.trim(),
        ...(input.image !== undefined ? { image: input.image } : {}),
        ...(input.coverImage !== undefined
          ? { coverImage: input.coverImage }
          : {}),
      },
    });
    revalidatePath("/");
    revalidatePath("/settings");
    return { success: true };
  } catch (error) {
    console.error("updateProfileSettings error:", error);
    return { success: false, error: "Failed to update profile" };
  }
}

export async function updateUsername(rawUsername: string) {
  const userId = await getDbUserId();
  if (!userId) return { success: false, error: "Unauthorized" };

  const normalized = rawUsername.trim().toLowerCase();
  if (!/^[a-z0-9_]{3,24}$/.test(normalized)) {
    return {
      success: false,
      error: "Username must be 3-24 characters (lowercase letters, numbers, underscores).",
    };
  }

  const current = await prisma.user.findUnique({
    where: { id: userId },
    select: { username: true, usernameUpdatedAt: true },
  });
  if (!current) return { success: false, error: "User not found" };
  if (current.username === normalized) {
    return { success: true, username: normalized };
  }

  if (current.usernameUpdatedAt) {
    const elapsedMs = Date.now() - new Date(current.usernameUpdatedAt).getTime();
    const cooldownMs = 24 * 60 * 60 * 1000;
    if (elapsedMs < cooldownMs) {
      const remainingMs = cooldownMs - elapsedMs;
      const hours = Math.floor(remainingMs / (60 * 60 * 1000));
      const mins = Math.ceil((remainingMs % (60 * 60 * 1000)) / (60 * 1000));
      return {
        success: false,
        error: `Username can only be changed once every 24 hours. Try again in ${hours}h ${mins}m.`,
      };
    }
  }

  const existing = await prisma.user.findUnique({
    where: { username: normalized },
    select: { id: true },
  });
  if (existing) {
    return { success: false, error: "That username is already taken." };
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      username: normalized,
      usernameUpdatedAt: new Date(),
    },
  });

  revalidatePath("/");
  revalidatePath("/settings");
  revalidatePath(`/profile/${normalized}`);
  return { success: true, username: normalized };
}

export async function updateUserRules(rules: UserRules) {
  const userId = await getDbUserId();
  if (!userId) return { success: false, error: "Unauthorized" };

  await prisma.user.update({
    where: { id: userId },
    data: {
      rules: rules as unknown as Record<string, string | boolean>,
      online: rules.showOnlineStatus,
    },
  });

  revalidatePath("/");
  revalidatePath("/settings");
  return { success: true };
}
