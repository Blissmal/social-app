"use client";

import { useCallback, useRef, useState } from "react";
import { PhotoIcon, XMarkIcon } from "@heroicons/react/24/outline";
import {
  ChatComposer,
  ChatComposerInput,
} from "@astryxdesign/core/Chat";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { useToast } from "@astryxdesign/core/Toast";
import ImageUpload from "../h-utils/ImageUpload";
import { useReply } from "@/hooks/useReply";
import { getChatId } from "@/utils/chat";

interface MessageInputProps {
  recId?: string;
  groupId?: string;
  chatPath: string;
  currentUserId: string;
  currentUsername: string;
}

const MessageInput = ({
  recId,
  groupId,
  chatPath,
  currentUserId,
  currentUsername,
}: MessageInputProps) => {
  const showToast = useToast();
  const [message, setMessage] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [showImageUpload, setShowImageUpload] = useState(false);
  const [loading, setLoading] = useState(false);
  const { replyTo, clearReply } = useReply();
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const emitTyping = useCallback(() => {
    if (typingTimeoutRef.current) return;
    if (!groupId && !recId) return;

    const chatId = groupId || getChatId(currentUserId, recId!);

    fetch("/api/messages/typing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chatId,
        username: currentUsername,
      }),
    });

    typingTimeoutRef.current = setTimeout(() => {
      typingTimeoutRef.current = null;
    }, 3000);
  }, [recId, groupId, currentUserId, currentUsername]);

  const handleSendMessage = async (submittedValue: string) => {
    const text = (submittedValue || message).trim();
    if (!text && !imageUrl) {
      showToast({ body: "Enter a message or attach an image", uniqueID: "msg-empty" });
      return;
    }
    setLoading(true);
    try {
      const body = {
        receiverId: recId,
        groupId,
        text: text || undefined,
        image: imageUrl || undefined,
        replyToId: replyTo?.id,
        chatPath,
      };
      const res = await fetch("/api/messages/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await res.json();
      if (!res.ok || !result.success) {
        showToast({ body: result.error || "Failed to send", uniqueID: "msg-err" });
      } else {
        setMessage("");
        setImageUrl("");
        clearReply();
        setShowImageUpload(false);
      }
    } catch {
      showToast({ body: "Network error sending message", uniqueID: "msg-net-err" });
    } finally {
      setLoading(false);
    }
  };

  const drawerContent =
    replyTo || showImageUpload ? (
      <VStack gap={2} padding={2}>
        {replyTo && (
          <Card variant="muted" padding={2}>
            <HStack justify="between" align="center" gap={2}>
              <Text size="sm" color="secondary" maxLines={1}>
                Replying to: {replyTo.text || "Image"}
              </Text>
              <Button
                label="Cancel reply"
                variant="ghost"
                size="sm"
                isIconOnly
                icon={<Icon icon={XMarkIcon} size="sm" />}
                onClick={clearReply}
              />
            </HStack>
          </Card>
        )}
        {showImageUpload && (
          <Card variant="muted" padding={2}>
            <ImageUpload
              endpoint="postImage"
              value={imageUrl}
              onChange={(url) => setImageUrl(url)}
            />
          </Card>
        )}
      </VStack>
    ) : undefined;

  return (
    <div style={{ padding: 12 }}>
      <ChatComposer
        value={message}
        onChange={(val) => {
          setMessage(val);
          emitTyping();
        }}
        onSubmit={handleSendMessage}
        isDisabled={loading}
        placeholder="Type a message..."
        input={<ChatComposerInput />}
        drawer={drawerContent}
        headerActions={
          <Button
            label="Attach image"
            variant="ghost"
            size="sm"
            isIconOnly
            icon={<Icon icon={PhotoIcon} size="sm" />}
            onClick={() => setShowImageUpload((prev) => !prev)}
          />
        }
      />
    </div>
  );
};

export default MessageInput;
