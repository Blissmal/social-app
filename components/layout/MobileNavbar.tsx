"use client";

import {
  BellIcon,
  HomeIcon,
  LogOutIcon,
  MenuIcon,
  MessageCircle,
  MoonIcon,
  SunIcon,
  UserIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { signOut, useSession } from "@/lib/auth-client";
import { useTheme } from "next-themes";
import Link from "next/link";
import { getNotifications } from "@/actions/notification.action";

function MobileNavbar() {
  const router = useRouter();
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const { data: session, isPending } = useSession();
  const user = session?.user as ({ id: string; email: string; username?: string | null }) | undefined;
  const isSignedIn = !!user;
  const isLoaded = !isPending;
  const { theme, setTheme } = useTheme();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const fetchNotifications = async () => {
      if (!user) return;
      try {
        const data = await getNotifications();
        const unread = data.filter((n) => !n.read).length;
        setUnreadCount(unread);
      } catch (error) {
        console.error("Failed to fetch notifications", error);
      }
    };

    fetchNotifications();
  }, [user]);

  const handleCloseMenu = () => setShowMobileMenu(false);

  return (
    <div className="flex md:hidden items-center space-x-2">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        className="mr-2"
      >
        <SunIcon className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
        <MoonIcon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
        <span className="sr-only">Toggle theme</span>
      </Button>

      <Sheet open={showMobileMenu} onOpenChange={setShowMobileMenu}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon">
            <MenuIcon className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="right" className="w-[300px]">
          <SheetHeader>
            <SheetTitle>Menu</SheetTitle>
          </SheetHeader>
          <nav className="flex flex-col space-y-4 mt-6">
            <Button
              variant="ghost"
              className="flex items-center gap-3 justify-start"
              asChild
            >
              <Link href="/" onClick={handleCloseMenu}>
                <HomeIcon className="w-4 h-4" />
                Home
              </Link>
            </Button>

            {isSignedIn ? (
              <>
                <Button
                  variant="ghost"
                  className="flex relative items-center gap-3 justify-start"
                  asChild
                >
                  <Link href="/notifications" onClick={handleCloseMenu}>
                    <BellIcon className="w-4 h-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs w-5 h-5 flex items-center justify-center rounded-full">
                        {unreadCount}
                      </span>
                    )}
                    Notifications
                  </Link>
                </Button>
                <Button
                  variant="ghost"
                  className="flex items-center gap-3 justify-start"
                  asChild
                >
                  <Link href="/chats" onClick={handleCloseMenu}>
                    <MessageCircle className="w-4 h-4" />
                    Chats
                  </Link>
                </Button>
                {isLoaded && (
                  <Button
                    variant="ghost"
                    className="flex items-center gap-3 justify-start"
                    asChild
                  >
                    <Link
                      href={`/profile/${
                        user?.username ?? user?.email.split("@")[0]
                      }`}
                      onClick={handleCloseMenu}
                    >
                      <UserIcon className="w-4 h-4" />
                      Profile
                    </Link>
                  </Button>
                )}
                <Button
                  variant="ghost"
                  className="flex items-center gap-3 justify-start w-full"
                  onClick={async () => {
                    handleCloseMenu();
                    await signOut();
                    router.push("/sign-in");
                    router.refresh();
                  }}
                >
                  <LogOutIcon className="w-4 h-4" />
                  Logout
                </Button>
              </>
            ) : (
              <Button variant="default" className="w-full" asChild>
                <Link href="/sign-in" onClick={handleCloseMenu}>
                  Sign In
                </Link>
              </Button>
            )}
          </nav>
        </SheetContent>
      </Sheet>
    </div>
  );
}

export default MobileNavbar;
