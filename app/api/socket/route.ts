import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { pusherServer } from "@/lib/pusher";

export async function POST(req: Request) {
  try {
    let body;

    const contentType = req.headers.get("content-type");

    // Support JSON and text/plain (used by navigator.sendBeacon)
    if (contentType?.includes("application/json")) {
      body = await req.json();
    } else {
      const text = await req.text();
      body = JSON.parse(text);
    }

    const { isOnline } = body;
    if (typeof isOnline !== "boolean") {
      return NextResponse.json(
        { error: "Invalid request body" },
        { status: 400 }
      );
    }

    const session = await getServerSession();
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, online: true },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (user.online !== isOnline) {
      await prisma.user.update({
        where: { id: user.id },
        data: { online: isOnline, lastSeen: new Date() },
      });

      await pusherServer.trigger("presence-chat", "user-status", {
        userId: user.id,
        isOnline,
      });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("❌ Error in /api/socket:", error);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}
