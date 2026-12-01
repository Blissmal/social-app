"use client";

import { useState } from "react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Icon } from "@astryxdesign/core/Icon";
import { VStack, HStack, StackItem } from "@astryxdesign/core/Layout";
import { useToast } from "@astryxdesign/core/Toast";
import {
  HandThumbUpIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  PaperAirplaneIcon,
} from "@heroicons/react/24/outline";
import { HandThumbUpIcon as HandThumbUpSolidIcon } from "@heroicons/react/24/solid";
import { createComment, toggleCommentLike } from "@/actions/post.action";

export interface ThreadComment {
  id: string;
  content: string;
  createdAt: Date | string;
  author: {
    id: string;
    username: string;
    image: string | null;
    name: string | null;
  };
  likes?: Array<{ userId: string }>;
  replies?: ThreadComment[];
}

function CommentNode({
  comment,
  postId,
  currentUserId,
  depth = 0,
}: {
  comment: ThreadComment;
  postId: string;
  currentUserId: string | null;
  depth?: number;
}) {
  const showToast = useToast();
  const [showReplies, setShowReplies] = useState(depth === 0 ? false : true);
  const [isReplying, setIsReplying] = useState(false);
  const [replyText, setReplyText] = useState(`@${comment.author.username} `);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [localReplies, setLocalReplies] = useState<ThreadComment[]>(
    comment.replies ?? []
  );
  const initialLiked =
    !!currentUserId &&
    (comment.likes?.some((l) => l.userId === currentUserId) ?? false);
  const [liked, setLiked] = useState(initialLiked);
  const [likeCount, setLikeCount] = useState(comment.likes?.length ?? 0);

  const handleLike = async () => {
    if (!currentUserId) {
      showToast({ body: "Sign in to like comments", uniqueID: "clike-auth" });
      return;
    }
    const next = !liked;
    setLiked(next);
    setLikeCount((c) => c + (next ? 1 : -1));
    await toggleCommentLike(comment.id);
  };

  const handleReplySubmit = async () => {
    if (!replyText.trim() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const res = await createComment(postId, replyText, comment.id);
      if (res?.success && res.comment) {
        setLocalReplies((prev) => [...prev, res.comment as ThreadComment]);
        setReplyText(`@${comment.author.username} `);
        setIsReplying(false);
        setShowReplies(true);
      } else {
        showToast({ body: "Failed to post reply", uniqueID: "reply-err" });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const replyCount = localReplies.length;

  return (
    <div style={{ position: "relative" }}>
      <HStack gap={3} align="start">
        <Link href={`/profile/${comment.author.username}`}>
          <Avatar
            name={comment.author.name ?? comment.author.username}
            src={comment.author.image ?? undefined}
            size={depth === 0 ? "sm" : "2xs" as "sm"}
          />
        </Link>

        <StackItem size="fill">
          <VStack gap={1}>
            <HStack gap={2} align="center" wrap="wrap">
              <Link href={`/profile/${comment.author.username}`}>
                <Text weight="semibold" size="sm">
                  @{comment.author.username}
                </Text>
              </Link>
              <Text color="secondary" size="2xs">
                {formatDistanceToNow(new Date(comment.createdAt), {
                  addSuffix: true,
                })}
              </Text>
            </HStack>

            <Text size="sm">{comment.content}</Text>

            <HStack gap={2} align="center">
              <Button
                label={`${likeCount}`}
                variant="ghost"
                size="sm"
                icon={
                  <Icon
                    icon={liked ? HandThumbUpSolidIcon : HandThumbUpIcon}
                    size="sm"
                  />
                }
                onClick={handleLike}
              />
              {currentUserId && depth < 2 && (
                <Button
                  label="Reply"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsReplying((p) => !p)}
                />
              )}
            </HStack>

            {isReplying && (
              <VStack gap={2} style={{ marginTop: 4 }}>
                <TextArea
                  label="Write a reply"
                  isLabelHidden
                  value={replyText}
                  onChange={setReplyText}
                  rows={2}
                />
                <HStack justify="end" gap={2}>
                  <Button
                    label="Cancel"
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsReplying(false)}
                  />
                  <Button
                    label={isSubmitting ? "Replying..." : "Reply"}
                    variant="primary"
                    size="sm"
                    isLoading={isSubmitting}
                    icon={<Icon icon={PaperAirplaneIcon} size="sm" />}
                    onClick={handleReplySubmit}
                  />
                </HStack>
              </VStack>
            )}

            {replyCount > 0 && (
              <div>
                <Button
                  label={`${replyCount} ${replyCount === 1 ? "reply" : "replies"}`}
                  variant="ghost"
                  size="sm"
                  icon={
                    <Icon
                      icon={showReplies ? ChevronUpIcon : ChevronDownIcon}
                      size="sm"
                    />
                  }
                  onClick={() => setShowReplies((p) => !p)}
                />
              </div>
            )}
          </VStack>
        </StackItem>
      </HStack>

      {/* YouTube-style curved thread connector lines */}
      {showReplies && replyCount > 0 && (
        <div
          style={{
            marginLeft: 15,
            paddingLeft: 20,
            marginTop: 6,
            borderLeft: "2px solid var(--color-border-subtle, rgba(128,128,128,0.28))",
          }}
        >
          <VStack gap={3}>
            {localReplies.map((reply) => (
              <div key={reply.id} style={{ position: "relative" }}>
                {/* Curved L-branch into each reply */}
                <span
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    left: -22,
                    top: -6,
                    width: 18,
                    height: 20,
                    borderLeft:
                      "2px solid var(--color-border-subtle, rgba(128,128,128,0.28))",
                    borderBottom:
                      "2px solid var(--color-border-subtle, rgba(128,128,128,0.28))",
                    borderBottomLeftRadius: 12,
                    pointerEvents: "none",
                  }}
                />
                <CommentNode
                  comment={reply}
                  postId={postId}
                  currentUserId={currentUserId}
                  depth={depth + 1}
                />
              </div>
            ))}
          </VStack>
        </div>
      )}
    </div>
  );
}

export function CommentThread({
  comments,
  postId,
  currentUserId,
}: {
  comments: ThreadComment[];
  postId: string;
  currentUserId: string | null;
}) {
  return (
    <VStack gap={4}>
      {comments.map((comment) => (
        <CommentNode
          key={comment.id}
          comment={comment}
          postId={postId}
          currentUserId={currentUserId}
          depth={0}
        />
      ))}
    </VStack>
  );
}
