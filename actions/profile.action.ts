"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { getDbUserId } from "./user.action";

export async function getProfileByUsername(username: string) {
    try {
      const user = await prisma.user.findUnique({
        where: { username: username },
        select: {
          id: true,
          name: true,
          username: true,
          bio: true,
          image: true,
          coverImage: true,
          location: true,
          website: true,
          rules: true,
          createdAt: true,
          _count: {
            select: {
              followers: true,
              following: true,
              posts: true,
            },
          },
        },
      });
  
      return user;
    } catch (error) {
      console.error("Error fetching profile:", error);
      throw new Error("Failed to fetch profile");
    }
  }

  const PROFILE_POST_INCLUDE = {
    author: {
      select: {
        id: true,
        name: true,
        username: true,
        image: true,
      },
    },
    comments: {
      where: { parentId: null },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            username: true,
            image: true,
          },
        },
        likes: { select: { userId: true } },
        replies: {
          include: {
            author: {
              select: { id: true, name: true, username: true, image: true },
            },
            likes: { select: { userId: true } },
            replies: {
              include: {
                author: {
                  select: { id: true, name: true, username: true, image: true },
                },
                likes: { select: { userId: true } },
              },
              orderBy: { createdAt: "asc" as const },
            },
          },
          orderBy: { createdAt: "asc" as const },
        },
      },
      orderBy: {
        createdAt: "asc" as const,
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
  };

  export async function getUserPosts(userId: string) {
    try {
      const posts = await prisma.post.findMany({
        where: {
          authorId: userId,
        },
        include: PROFILE_POST_INCLUDE,
        orderBy: {
          createdAt: "desc",
        },
      });
  
      return posts;
    } catch (error) {
      console.error("Error fetching user posts:", error);
      throw new Error("Failed to fetch user posts");
    }
  }

  export async function getUserLikedPosts(userId: string) {
    try {
      const likedPosts = await prisma.post.findMany({
        where: {
          likes: {
            some: {
              userId,
            },
          },
        },
        include: PROFILE_POST_INCLUDE,
        orderBy: {
          createdAt: "desc",
        },
      });
  
      return likedPosts;
    } catch (error) {
      console.error("Error fetching liked posts:", error);
      throw new Error("Failed to fetch liked posts");
    }
  }

  export async function updateProfile(formData: FormData) {
    try {
      const userId = await getDbUserId();
      if (!userId) throw new Error("Unauthorized");
  
      const name = formData.get("name") as string;
      const bio = formData.get("bio") as string;
      const location = formData.get("location") as string;
      const website = formData.get("website") as string;
  
      const user = await prisma.user.update({
        where: { id: userId },
        data: {
          name,
          bio,
          location,
          website,
        },
      });
  
      revalidatePath("/profile");
      return { success: true, user };
    } catch (error) {
      console.error("Error updating profile:", error);
      return { success: false, error: "Failed to update profile" };
    }
  }

  export async function isFollowing(userId: string) {
    try {
      const currentUserId = await getDbUserId();
      if (!currentUserId) return false;
  
      const follow = await prisma.follows.findUnique({
        where: {
          followerId_followingId: {
            followerId: currentUserId,
            followingId: userId,
          },
        },
      });
  
      return !!follow;
    } catch (error) {
      console.error("Error checking follow status:", error);
      return false;
    }
  }