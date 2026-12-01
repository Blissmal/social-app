import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
  },
  user: {
    additionalFields: {
      username: {
        type: "string",
        required: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const rawBase =
            (user as { username?: string }).username ||
            user.email.split("@")[0] ||
            "user";
          const sanitized = rawBase
            .toLowerCase()
            .replace(/[^a-z0-9_]/g, "_")
            .slice(0, 24);
          const existing = await prisma.user.findUnique({
            where: { username: sanitized },
            select: { id: true },
          });
          const finalUsername = existing
            ? `${sanitized}_${Math.random().toString(36).slice(2, 6)}`
            : sanitized;
          return {
            data: {
              ...user,
              username: finalUsername,
            },
          };
        },
      },
    },
  },
  plugins: [nextCookies()],
});

export async function getServerSession() {
  return auth.api.getSession({
    headers: await headers(),
  });
}

export async function getServerUser() {
  const session = await getServerSession();
  if (!session?.user?.id) return null;
  return prisma.user.findUnique({
    where: { id: session.user.id },
  });
}
