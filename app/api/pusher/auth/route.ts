import { getServerSession } from "@/lib/auth";
import { NextResponse } from "next/server";
import { pusherServer } from "@/lib/pusher";

export async function POST(req: Request) {
  const session = await getServerSession();
  const user = session?.user as ({ id: string; name?: string | null; image?: string | null; username?: string | null }) | undefined;
  if (!user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const bodyText = await req.text();
  const params = new URLSearchParams(bodyText);

  const socketId = params.get("socket_id");
  const channelName = params.get("channel_name");

  if (!socketId || !channelName) {
    return NextResponse.json({ error: "Missing socket_id or channel_name" }, { status: 400 });
  }

  const presenceData = {
    user_id: user.id,
    user_info: {
      name: user.name ?? undefined,
      username: user.username ?? undefined,
      image: user.image ?? undefined,
    },
  };

  const authResponse = pusherServer.authorizeChannel(socketId, channelName, presenceData);

  return NextResponse.json(authResponse);
}
