"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  UserIcon,
  UserGroupIcon,
  MagnifyingGlassIcon,
} from "@heroicons/react/24/outline";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Divider } from "@astryxdesign/core/Divider";
import { Icon } from "@astryxdesign/core/Icon";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Text } from "@astryxdesign/core/Text";
import { VStack, HStack, StackItem } from "@astryxdesign/core/Layout";
import CreateGroupModal from "./CreateGroupModal";
import { useOnlineUsers } from "@/store/onlineUsers";
import { useTypingIndicatorsMap } from "@/hooks/useTypingIndicatorsMap";
import { usePusher } from "@/hooks/usePusher";

type SidebarClientProps = {
  initialUsers: {
    id: string;
    username: string;
    image: string | null;
    online: boolean;
  }[];
  groups: {
    id: string;
    name: string;
  }[];
  username: string;
  currentUid: string;
};

export default function SidebarClient({
  initialUsers,
  groups,
  username,
  currentUid,
}: SidebarClientProps) {
  const pathname = usePathname();
  const [search, setSearch] = useState("");

  const typingMap = useTypingIndicatorsMap({
    currentUserId: currentUid,
    currentUsername: username,
    users: initialUsers,
  });

  usePusher();
  const onlineMap = useOnlineUsers((state) => state.onlineUsers);

  const q = search.trim().toLowerCase();
  const filteredUsers = q
    ? initialUsers.filter((u) => u.username.toLowerCase().includes(q))
    : initialUsers;
  const filteredGroups = q
    ? groups.filter((g) => g.name.toLowerCase().includes(q))
    : groups;

  return (
    <VStack
      gap={3}
      padding={3}
      style={{
        width: 280,
        flexShrink: 0,
        height: "100%",
        overflowY: "auto",
      }}
    >
      <TextInput
        label="Search chats"
        isLabelHidden
        value={search}
        onChange={setSearch}
        placeholder="Search people or groups..."
        size="sm"
        startIcon={<Icon icon={MagnifyingGlassIcon} size="sm" />}
        hasClear
      />

      <HStack justify="between" align="center">
        <HStack gap={2} align="center">
          <Icon icon={UserIcon} size="sm" />
          <Text weight="semibold" size="sm">
            Direct Messages
          </Text>
        </HStack>
        <Badge variant="neutral" label={filteredUsers.length} />
      </HStack>

      <VStack gap={1}>
        {filteredUsers.map((user) => {
          const isOnline = onlineMap[user.id] ?? user.online;
          const isTyping = typingMap[user.id];
          const href = `/chats/${user.username}`;
          const isActive = pathname === href;

          return (
            <Link
              key={user.id}
              href={href}
              style={{
                display: "block",
                padding: "8px 10px",
                borderRadius: "var(--radius-md)",
                background: isActive
                  ? "var(--color-bg-muted, rgba(128,128,128,0.16))"
                  : "transparent",
              }}
            >
              <HStack gap={3} align="center">
                <Avatar
                  name={user.username}
                  src={user.image ?? undefined}
                  size="md"
                />
                <StackItem size="fill">
                  <VStack gap={0}>
                    <HStack justify="between" align="center" gap={2}>
                      <Text weight="semibold" size="sm" maxLines={1}>
                        @{user.username}
                      </Text>
                      <Badge
                        variant={
                          isTyping ? "info" : isOnline ? "success" : "neutral"
                        }
                        label={
                          isTyping ? "typing" : isOnline ? "online" : "offline"
                        }
                      />
                    </HStack>
                  </VStack>
                </StackItem>
              </HStack>
            </Link>
          );
        })}
      </VStack>

      <Divider />

      <HStack justify="between" align="center">
        <HStack gap={2} align="center">
          <Icon icon={UserGroupIcon} size="sm" />
          <Text weight="semibold" size="sm">
            Groups
          </Text>
        </HStack>
        <CreateGroupModal users={initialUsers} />
      </HStack>

      <VStack gap={1}>
        {filteredGroups.map((group) => {
          const href = `/chats/${group.id}`;
          const isActive = pathname === href;

          return (
            <Link
              key={group.id}
              href={href}
              style={{
                display: "block",
                padding: "8px 10px",
                borderRadius: "var(--radius-md)",
                background: isActive
                  ? "var(--color-bg-muted, rgba(128,128,128,0.16))"
                  : "transparent",
              }}
            >
              <HStack gap={3} align="center">
                <Avatar name={group.name} src="/group.png" size="sm" />
                <Text weight="medium" size="sm" maxLines={1}>
                  {group.name}
                </Text>
              </HStack>
            </Link>
          );
        })}
      </VStack>
    </VStack>
  );
}
