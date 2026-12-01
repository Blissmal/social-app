import { getServerUser } from "@/lib/auth";
import React from "react";
import { getUserById } from "@/actions/user.action";
import Link from "next/link";
import { LinkIcon, MapPinIcon } from "@heroicons/react/24/outline";
import { Card } from "@astryxdesign/core/Card";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Divider } from "@astryxdesign/core/Divider";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Heading, Text } from "@astryxdesign/core/Text";

export const Sidebar = async () => {
  const authUser = await getServerUser();
  if (!authUser) return <UnAuthenticatedSidebar />;

  const user = await getUserById(authUser.id);
  if (!user) return null;

  return (
    <Card variant="default" padding={5}>
      <VStack gap={4} align="center">
        <Link href={`/profile/${user.username}`}>
          <VStack gap={2} align="center">
            <Avatar
              name={user.name ?? user.username}
              src={user.image ?? undefined}
              size="lg"
            />
            <VStack gap={0} align="center">
              <Heading level={3}>{user.name ?? user.username}</Heading>
              <Text color="secondary" size="sm">
                @{user.username}
              </Text>
            </VStack>
          </VStack>
        </Link>

        {user.bio && (
          <Text color="secondary" size="sm" justify="center">
            {user.bio}
          </Text>
        )}

        <Divider />

        <HStack justify="around" align="center" style={{ width: "100%" }}>
          <VStack gap={0} align="center">
            <Text weight="semibold">{user._count.following}</Text>
            <Text color="secondary" size="2xs">
              Following
            </Text>
          </VStack>
          <Divider orientation="vertical" />
          <VStack gap={0} align="center">
            <Text weight="semibold">{user._count.followers}</Text>
            <Text color="secondary" size="2xs">
              Followers
            </Text>
          </VStack>
        </HStack>

        <Divider />

        <VStack gap={2} style={{ width: "100%" }}>
          <HStack gap={2} align="center">
            <Icon icon={MapPinIcon} size="sm" />
            <Text color="secondary" size="sm">
              {user.location || "No location"}
            </Text>
          </HStack>
          <HStack gap={2} align="center">
            <Icon icon={LinkIcon} size="sm" />
            {user.website ? (
              <a
                href={
                  user.website.startsWith("http")
                    ? user.website
                    : `https://${user.website}`
                }
                target="_blank"
                rel="noreferrer"
              >
                <Text color="accent" size="sm">
                  {user.website}
                </Text>
              </a>
            ) : (
              <Text color="secondary" size="sm">
                No website
              </Text>
            )}
          </HStack>
        </VStack>
      </VStack>
    </Card>
  );
};

export default Sidebar;

const UnAuthenticatedSidebar = () => (
  <Card variant="default" padding={5}>
    <VStack gap={3} align="center">
      <Heading level={3}>Welcome Back!</Heading>
      <Text color="secondary" size="sm" justify="center">
        Login to access your profile and connect with others.
      </Text>
      <Button
        label="Login"
        href="/sign-in"
        as={Link}
        variant="secondary"
        width="100%"
      />
      <Button
        label="Sign Up"
        href="/sign-up"
        as={Link}
        variant="primary"
        width="100%"
      />
    </VStack>
  </Card>
);
