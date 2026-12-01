import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { pusherServer } from "@/lib/pusher";

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { username, online } = await req.json();

    if (typeof username !== "string" || typeof online !== "boolean") {
      return NextResponse.json({ error: "Invalid data" }, { status: 400 });
    }

    await prisma.user.update({
      where: { username },
      data: {
        online,
        lastSeen: online ? undefined : new Date(),
      },
    });

    await pusherServer.trigger("user-status", "status-updated", {
      username,
      online,
      lastSeen: online ? null : new Date().toISOString(),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
