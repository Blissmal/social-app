import Link from "next/link";
import React from "react";
import { Toolbar } from "@astryxdesign/core/Toolbar";
import { HStack } from "@astryxdesign/core/Layout";
import { Heading } from "@astryxdesign/core/Text";
import DesktopNavbar from "./DesktopNavbar";
import MobileNavbar from "./MobileNavbar";

const Navbar = async () => {
  return (
    <Toolbar
      label="Primary navigation"
      size="lg"
      dividers={["bottom"]}
      startContent={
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
  );
};

export default Navbar;
