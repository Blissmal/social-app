"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { AppShell } from "@astryxdesign/core/AppShell";
import { TopNav } from "@astryxdesign/core/TopNav";
import { Heading } from "@astryxdesign/core/Text";
import { HStack } from "@astryxdesign/core/Layout";
import DesktopNavbar from "./DesktopNavbar";
import MobileNavbar from "./MobileNavbar";

export function AppShellWrapper({ children }: { children: ReactNode }) {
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
    >
      <div className="socially-shell-container">{children}</div>
    </AppShell>
  );
}
