"use client"
import { BellIcon, HomeIcon, LogOutIcon, MessageCircle, UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut, useSession } from "@/lib/auth-client";
import { getNotifications } from "@/actions/notification.action";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import ModeToggle from "../user/ModeToggle";

function DesktopNavbar() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const user = session?.user as (typeof session extends null ? never : { id: string; email: string; name?: string | null; username?: string | null }) | undefined;
  const isLoaded = !isPending;
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const fetchNotifications = async () => {
      if (!user) return;
      try {
        const data = await getNotifications();
        const unread = data.filter((n) => !n.read).length;
        setUnreadCount(unread);
        if (unread > unreadCount) {
          toast("New unread notifications!", {
            icon: "🔔",
            style: {
              background: "#3b82f6",
              color: "#fff",
            },
          });
        }
      } catch (error) {
        console.error("Failed to fetch notifications", error);
      }
    };

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 10000);

    return () => clearInterval(interval); 
  }, [user]);

  return (
    <div className="hidden md:flex items-center space-x-4">
      <ModeToggle />

      <Button variant="ghost" className="flex items-center gap-2" asChild>
        <Link href="/">
          <HomeIcon className="w-4 h-4" />
          <span className="hidden lg:inline">Home</span>
        </Link>
      </Button>

      {isLoaded ? (
        user ? (
          <>
            <Button variant="ghost" className="flex items-center gap-2 relative" asChild>
              <Link href="/notifications">
                <BellIcon className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs w-5 h-5 flex items-center justify-center rounded-full">
                    {unreadCount}
                  </span>
                )}
                <span className="hidden lg:inline">Notifications</span>
              </Link>
            </Button>

            <Button variant="ghost" className="flex items-center gap-2" asChild>
              <Link
                href={`/profile/${
                  user.username ?? user.email.split("@")[0]
                }`}
              >
                <UserIcon className="w-4 h-4" />
                <span className="hidden lg:inline">Profile</span>
              </Link>
            </Button>

            <Button variant="ghost" className="flex items-center gap-2" asChild>
              <Link href="/chats">
                <MessageCircle className="w-4 h-4" />
                <span className="hidden lg:inline">Chats</span>
              </Link>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              className="flex items-center gap-2"
              onClick={async () => {
                await signOut();
                router.push("/sign-in");
                router.refresh();
              }}
            >
              <LogOutIcon className="w-4 h-4" />
              <span className="hidden lg:inline">Sign Out</span>
            </Button>
          </>
        ) : (
          <Button variant="default" asChild>
            <Link href="/sign-in">Sign In</Link>
          </Button>
        )
      ) : (
        <span>Loading...</span>
      )}
    </div>
  );
}

export default DesktopNavbar;
