"use server";

import { prisma } from "@/lib/prisma";
import { getServerSession, getServerUser } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export const updateUserImage = async () => {
  // Better Auth stores user.image directly on the User table.
  return;
};

export const syncUser = async () => {
  try {
    return await getServerUser();
  } catch (error) {
    console.log("Error: ", error);
    return null;
  }
};

export const getUserById = async (userId: string) => {
  return prisma.user.findUnique({
    where: {
      id: userId,
    },
    include: {
      _count: {
        select: { followers: true, following: true, posts: true },
      },
    },
  });
};

export const getUserByClerdId = getUserById;

export const getDbUserId = async () => {
  const session = await getServerSession();
  return session?.user?.id ?? null;
};

export const getRandomUsers = async () => {
  try {
    const userId = await getDbUserId();

    if (!userId) return [];
    const randomUsers = await prisma.user.findMany({
      where: {
        AND: [
          {
            NOT: {
              id: userId,
            },
          },
          {
            NOT: {
              followers: {
                some: {
                  followerId: userId,
                },
              },
            },
          },
        ],
      },
      select: {
        id: true,
        name: true,
        username: true,
        image: true,
        _count: {
          select: {
            followers: true,
          },
        },
      },
      take: 3,
    });
    return randomUsers;
  } catch (error) {
    console.log("Error fetching random users: ", error);
    return [];
  }
};

export const toggleFollow = async (targetUserId: string) => {
  try {
    const userId = await getDbUserId();

    if (!userId) return;

    if (userId === targetUserId) throw new Error("You cannot follow yourself");
    const existingFollow = await prisma.follows.findUnique({
      where: {
        followerId_followingId: {
          followerId: userId,
          followingId: targetUserId
        }
      }
    })

    if (existingFollow) {
      await prisma.follows.delete({
        where: {
          followerId_followingId: {
            followerId: userId,
            followingId: targetUserId
          }
        }
      })
    } else {
      await prisma.$transaction([
        prisma.follows.create({
          data: {
            followerId: userId,
            followingId: targetUserId
          }
        }),
        prisma.notification.create({
          data: {
            userId: targetUserId,
            type: "FOLLOW",
            creatorId: userId
          }
        })
      ]);
    }
    revalidatePath("/")
    return { success: true };
  } catch (error) {
    console.log("Error toggling follow: ", error);
    return { success: false, error: "Error toggling follow" };
  }
};
