"use client";

import Link from "next/link";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Toolbar } from "@astryxdesign/core/Toolbar";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { usePusher } from "@/hooks/usePusher";
import { useTypingIndicator } from "@/hooks/useTypingIndicator";
import { getChatId } from "@/utils/chat";
import { useOnlineUsers } from "@/store/onlineUsers";
import { useLastSeenText } from "@/hooks/useLastSeenText";

export default function ChatHeaderClient({
  username,
  userId,
  image,
  initialOnline,
  initialLastSeen,
  currentUserId,
  currentUsername,
}: {
  username: string;
  userId: string;
  image: string | null;
  initialOnline: boolean;
  initialLastSeen: Date | null;
  currentUserId: string;
  currentUsername: string;
}) {
  const online = useOnlineUsers(
    (state) => state.onlineUsers[userId] ?? initialOnline
  );
  const lastSeen = useOnlineUsers(
    (state) => state.lastSeenMap[userId] ?? initialLastSeen
  );
  const lastSeenText = useLastSeenText(lastSeen, online);

  usePusher();

  const chatId = getChatId(currentUserId, userId);
  const { typingUser } = useTypingIndicator({ chatId, currentUsername });

  return (
    <Toolbar
      label="Chat header"
      size="md"
      dividers={["bottom"]}
      startContent={
        <HStack gap={3} align="center">
          <Avatar name={username} src={image ?? undefined} size="md" />
          <VStack gap={0}>
            <HStack gap={2} align="center">
              <Text weight="semibold">{username}</Text>
              <Badge
                variant={typingUser ? "info" : online ? "success" : "neutral"}
                label={
                  typingUser
                    ? `${typingUser} is typing...`
                    : online
                      ? "Online"
                      : lastSeenText
                }
              />
            </HStack>
          </VStack>
        </HStack>
      }
      endContent={
        <Button
          label="Close chat"
          href="/chats"
          as={Link}
          variant="ghost"
          size="sm"
          isIconOnly
          icon={<Icon icon={XMarkIcon} size="sm" />}
        />
      }
    />
  );
}
