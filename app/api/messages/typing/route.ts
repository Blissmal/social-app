import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { pusherServer } from "@/lib/pusher";

export async function POST(req: Request) {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { chatId, username } = body;

  if (!chatId || !username) {
    return NextResponse.json(
      { error: "Missing chatId or username" },
      { status: 400 }
    );
  }

  await pusherServer.trigger(`private-chat-typing-${chatId}`, "typing", {
    username,
    userId: session.user.id,
  });

  return NextResponse.json({ success: true });
}
