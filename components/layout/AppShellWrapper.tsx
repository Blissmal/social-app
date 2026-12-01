"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AppShell } from "@astryxdesign/core/AppShell";
import { TopNav } from "@astryxdesign/core/TopNav";
import {
  SideNav,
  SideNavItem,
  SideNavSection,
} from "@astryxdesign/core/SideNav";
import { Heading } from "@astryxdesign/core/Text";
import { HStack } from "@astryxdesign/core/Layout";
import {
  HomeIcon,
  BellIcon,
  ChatBubbleLeftRightIcon,
  UserIcon,
  Cog6ToothIcon,
} from "@heroicons/react/24/outline";
import { useSession } from "@/lib/auth-client";
import DesktopNavbar from "./DesktopNavbar";
import MobileNavbar from "./MobileNavbar";

export function AppShellWrapper({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const user = session?.user as
    | { id: string; email: string; username?: string | null }
    | undefined;
  const profileHref = user
    ? `/profile/${user.username ?? user.email.split("@")[0]}`
    : "/sign-in";

  const isAuthRoute = pathname === "/sign-in" || pathname === "/sign-up";

  if (isAuthRoute) {
    return <>{children}</>;
  }

  return (
    <AppShell
      height="auto"
      variant="surface"
      contentPadding={6}
      topNav={
        <TopNav
          label="Primary navigation"
          heading={
            <Link href="/">
              <Heading level={2}>Socially</Heading>
            </Link>
          }
          endContent={
            <HStack gap={2} align="center">
              <DesktopNavbar />
              <MobileNavbar />
            </HStack>
          }
        />
      }
      sideNav={
        <SideNav collapsible={{ defaultIsCollapsed: false, hasButton: true }}>
          <SideNavSection title="Discover">
            <SideNavItem
              label="Home Feed"
              href="/"
              as={Link}
              icon={HomeIcon}
              isSelected={pathname === "/"}
            />
            <SideNavItem
              label="Notifications"
              href="/notifications"
              as={Link}
              icon={BellIcon}
              isSelected={pathname.startsWith("/notifications")}
            />
            <SideNavItem
              label="Messages"
              href="/chats"
              as={Link}
              icon={ChatBubbleLeftRightIcon}
              isSelected={pathname.startsWith("/chats")}
            />
          </SideNavSection>

          <SideNavSection title="Account">
            <SideNavItem
              label="My Profile"
              href={profileHref}
              as={Link}
              icon={UserIcon}
              isSelected={pathname.startsWith("/profile")}
            />
            <SideNavItem
              label="Settings & Rules"
              href="/settings"
              as={Link}
              icon={Cog6ToothIcon}
              isSelected={pathname.startsWith("/settings")}
            />
          </SideNavSection>
        </SideNav>
      }
    >
      <div className="socially-shell-container">{children}</div>
    </AppShell>
  );
}
