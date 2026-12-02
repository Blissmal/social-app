"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { AnimatePresence } from "framer-motion";
import { useReply } from "@/hooks/useReply";
import SwipeableMessage from "./SwipeableMessage";
import { useChatPusher } from "@/hooks/useChatPusher";
import { Divider } from "@astryxdesign/core/Divider";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { VStack } from "@astryxdesign/core/Layout";

const getDateLabel = (date: Date): string => {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

export default function ChatMessages({
  initialMessages,
  senderId,
  isGroupChat,
  groupId,
  userId,
}: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  initialMessages: any[];
  senderId: string;
  isGroupChat: boolean;
  groupId?: string;
  userId?: string;
}) {
  const [messages, setMessages] = useState(initialMessages);
  const { setReply } = useReply();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleNewMessage = useCallback((message: any) => {
    setMessages((prev) => [...prev, message]);
  }, []);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useChatPusher({
    channelKey: isGroupChat
      ? `presence-chat-group-${groupId}`
      : `presence-chat-user-${userId}`,
    onNewMessage: handleNewMessage,
  });

  return (
    <VStack
      gap={3}
      padding={4}
      style={{ flex: 1, overflowY: "auto", overflowX: "hidden" }}
    >
      {messages.length === 0 ? (
        <EmptyState
          title="No messages yet"
          description="Send a message below to start the conversation."
          isCompact
        />
      ) : (
        <AnimatePresence initial={false}>
          {messages.map((message, index) => {
            const isSender = message.senderId === senderId;
            const repliedMessage = message.replyToId
              ? messages.find((msg) => msg.id === message.replyToId)
              : null;

            const prevMessage = messages[index - 1];
            const showAvatar =
              !prevMessage || prevMessage.senderId !== message.senderId;

            const currentDate = new Date(message.createdAt);
            const prevDate = prevMessage
              ? new Date(prevMessage.createdAt)
              : null;
            const showDateLabel =
              !prevDate ||
              currentDate.toDateString() !== prevDate.toDateString();

            return (
              <VStack key={message.id} gap={2}>
                {showDateLabel && <Divider label={getDateLabel(currentDate)} />}
                <SwipeableMessage
                  message={message}
                  isSender={isSender}
                  repliedMessage={repliedMessage}
                  onReply={() => setReply(message)}
                  showAvatar={showAvatar}
                />
              </VStack>
            );
          })}
        </AnimatePresence>
      )}
      <div ref={messagesEndRef} />
    </VStack>
  );
}
