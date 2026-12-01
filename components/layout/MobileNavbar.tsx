"use client";

import {
  BellIcon,
  HomeIcon,
  ArrowRightStartOnRectangleIcon,
  Bars3Icon,
  ChatBubbleLeftRightIcon,
  UserIcon,
} from "@heroicons/react/24/outline";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Icon } from "@astryxdesign/core/Icon";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Divider } from "@astryxdesign/core/Divider";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { signOut, useSession } from "@/lib/auth-client";
import { resetPusherClient } from "@/lib/pusherClient";
import Link from "next/link";
import { getNotifications } from "@/actions/notification.action";
import ModeToggle from "../user/ModeToggle";

function MobileNavbar() {
  const router = useRouter();
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const { data: session, isPending } = useSession();
  const user = session?.user as
    | { id: string; email: string; username?: string | null }
    | undefined;
  const isSignedIn = !!user;
  const isLoaded = !isPending;
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const fetchNotifications = async () => {
      if (!user) return;
      try {
        const data = await getNotifications();
        setUnreadCount(data.filter((n) => !n.read).length);
      } catch (error) {
        console.error("Failed to fetch notifications", error);
      }
    };

    fetchNotifications();
  }, [user]);

  const handleCloseMenu = () => setShowMobileMenu(false);

  return (
    <div className="flex md:hidden items-center">
      <HStack gap={2} align="center">
        <ModeToggle />
        <Button
          label="Open menu"
          variant="ghost"
          size="sm"
          isIconOnly
          icon={<Icon icon={Bars3Icon} size="md" />}
          onClick={() => setShowMobileMenu(true)}
        />
      </HStack>

      <Dialog isOpen={showMobileMenu} onOpenChange={setShowMobileMenu}>
        <DialogHeader title="Menu" />
        <VStack gap={2} padding={4}>
          <Button
            label="Home"
            href="/"
            as={Link}
            variant="ghost"
            width="100%"
            icon={<Icon icon={HomeIcon} size="sm" />}
            onClick={handleCloseMenu}
          />

          {isSignedIn ? (
            <>
              <Button
                label="Notifications"
                href="/notifications"
                as={Link}
                variant="ghost"
                width="100%"
                icon={<Icon icon={BellIcon} size="sm" />}
                endContent={
                  unreadCount > 0 ? (
                    <Badge variant="error" label={unreadCount} />
                  ) : undefined
                }
                onClick={handleCloseMenu}
              />
              <Button
                label="Chats"
                href="/chats"
                as={Link}
                variant="ghost"
                width="100%"
                icon={<Icon icon={ChatBubbleLeftRightIcon} size="sm" />}
                onClick={handleCloseMenu}
              />
              {isLoaded && (
                <Button
                  label="Profile"
                  href={`/profile/${user?.username ?? user?.email.split("@")[0]}`}
                  as={Link}
                  variant="ghost"
                  width="100%"
                  icon={<Icon icon={UserIcon} size="sm" />}
                  onClick={handleCloseMenu}
                />
              )}
              <Divider />
              <Button
                label="Logout"
                variant="ghost"
                width="100%"
                icon={<Icon icon={ArrowRightStartOnRectangleIcon} size="sm" />}
                onClick={async () => {
                  handleCloseMenu();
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
              width="100%"
              onClick={handleCloseMenu}
            />
          )}
        </VStack>
      </Dialog>
    </div>
  );
}

export default MobileNavbar;
