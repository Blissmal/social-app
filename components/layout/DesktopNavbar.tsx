"use client";

import {
  BellIcon,
  HomeIcon,
  ChatBubbleLeftRightIcon,
  UserIcon,
  ArrowRightStartOnRectangleIcon,
} from "@heroicons/react/24/outline";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Icon } from "@astryxdesign/core/Icon";
import { HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { useToast } from "@astryxdesign/core/Toast";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut, useSession } from "@/lib/auth-client";
import { resetPusherClient } from "@/lib/pusherClient";
import { getNotifications } from "@/actions/notification.action";
import { useEffect, useState } from "react";
import ModeToggle from "../user/ModeToggle";

function DesktopNavbar() {
  const router = useRouter();
  const showToast = useToast();
  const { data: session, isPending } = useSession();
  const user = session?.user as
    | { id: string; email: string; name?: string | null; username?: string | null }
    | undefined;
  const isLoaded = !isPending;
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const fetchNotifications = async () => {
      if (!user) return;
      try {
        const data = await getNotifications();
        const unread = data.filter((n) => !n.read).length;
        setUnreadCount((prev) => {
          if (unread > prev && prev > 0) {
            showToast({
              body: "New unread notifications!",
              uniqueID: "unread-notif",
            });
          }
          return unread;
        });
      } catch (error) {
        console.error("Failed to fetch notifications", error);
      }
    };

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 10000);
    return () => clearInterval(interval);
  }, [user, showToast]);

  return (
    <div className="hidden md:flex items-center">
      <HStack gap={2} align="center">
        <ModeToggle />

        <Button
          label="Home"
          href="/"
          as={Link}
          variant="ghost"
          size="sm"
          icon={<Icon icon={HomeIcon} size="sm" />}
        />

        {isLoaded ? (
          user ? (
            <>
              <Button
                label="Notifications"
                href="/notifications"
                as={Link}
                variant="ghost"
                size="sm"
                icon={<Icon icon={BellIcon} size="sm" />}
                endContent={
                  unreadCount > 0 ? (
                    <Badge variant="error" label={unreadCount} />
                  ) : undefined
                }
              />

              <Button
                label="Profile"
                href={`/profile/${user.username ?? user.email.split("@")[0]}`}
                as={Link}
                variant="ghost"
                size="sm"
                icon={<Icon icon={UserIcon} size="sm" />}
              />

              <Button
                label="Chats"
                href="/chats"
                as={Link}
                variant="ghost"
                size="sm"
                icon={<Icon icon={ChatBubbleLeftRightIcon} size="sm" />}
              />

              <Button
                label="Sign Out"
                variant="ghost"
                size="sm"
                icon={<Icon icon={ArrowRightStartOnRectangleIcon} size="sm" />}
                onClick={async () => {
                  resetPusherClient();
                  await signOut();
                  router.push("/sign-in");
                  router.refresh();
                }}
              />
            </>
          ) : (
            <Button
              label="Sign In"
              href="/sign-in"
              as={Link}
              variant="primary"
              size="sm"
            />
          )
        ) : (
          <Text color="secondary" size="sm">
            Loading...
          </Text>
        )}
      </HStack>
    </div>
  );
}

export default DesktopNavbar;
