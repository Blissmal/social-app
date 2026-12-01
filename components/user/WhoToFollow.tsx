import { getRandomUsers } from "@/actions/user.action";
import Link from "next/link";
import { Card } from "@astryxdesign/core/Card";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Heading, Text } from "@astryxdesign/core/Text";
import { VStack, HStack, StackItem } from "@astryxdesign/core/Layout";
import FollowButton from "./FollowButton";

const WhoToFollow = async () => {
  const users = await getRandomUsers();
  if (users.length === 0) return null;

  return (
    <Card variant="default" padding={5}>
      <VStack gap={4}>
        <Heading level={3}>Who to follow</Heading>
        <VStack gap={3}>
          {users.map((user) => (
            <HStack key={user.id} gap={3} align="center" justify="between">
              <HStack gap={2} align="center">
                <Link href={`/profile/${user.username}`}>
                  <Avatar
                    name={user.name ?? user.username}
                    src={user.image ?? undefined}
                    size="md"
                  />
                </Link>
                <StackItem size="fill">
                  <VStack gap={0}>
                    <Link href={`/profile/${user.username}`}>
                      <Text weight="semibold" size="sm">
                        {user.name ?? user.username}
                      </Text>
                    </Link>
                    <Text color="secondary" size="2xs">
                      @{user.username} · {user._count.followers} followers
                    </Text>
                  </VStack>
                </StackItem>
              </HStack>
              <FollowButton userId={user.id} />
            </HStack>
          ))}
        </VStack>
      </VStack>
    </Card>
  );
};

export default WhoToFollow;
