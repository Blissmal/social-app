import Pusher from "pusher-js";

let pusher: Pusher | null = null;

export const getPusherClient = () => {
  if (typeof window === "undefined") {
    return null as unknown as Pusher;
  }
  if (!pusher) {
    pusher = new Pusher(process.env.NEXT_PUBLIC_PUSHER_KEY!, {
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
      channelAuthorization: {
        endpoint: "/api/pusher/auth",
        transport: "ajax",
      },
      forceTLS: true,
    });
  }
  return pusher;
};

export const resetPusherClient = () => {
  if (pusher) {
    pusher.disconnect();
    pusher = null;
  }
};
