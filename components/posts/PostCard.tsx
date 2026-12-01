"use client";

import {
  createComment,
  deletePost,
  getPosts,
  toggleBookmark,
  toggleLike,
  votePoll,
} from "@/actions/post.action";
import { useSession } from "@/lib/auth-client";
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import {
  HeartIcon,
  ArrowRightEndOnRectangleIcon,
  ChatBubbleOvalLeftIcon,
  PaperAirplaneIcon,
  BookmarkIcon,
  ShareIcon,
} from "@heroicons/react/24/outline";
import {
  HeartIcon as HeartSolidIcon,
  BookmarkIcon as BookmarkSolidIcon,
} from "@heroicons/react/24/solid";
import { motion, useAnimation, useInView } from "framer-motion";
import { Card } from "@astryxdesign/core/Card";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Text } from "@astryxdesign/core/Text";
import { Icon } from "@astryxdesign/core/Icon";
import { Divider } from "@astryxdesign/core/Divider";
import { VStack, HStack, StackItem } from "@astryxdesign/core/Layout";
import { useToast } from "@astryxdesign/core/Toast";
import { DeleteAlertDialog } from "./DeleteAlertDialog";
import PostCardImageContainer from "./PostCardImageContainer";
import { CommentThread, type ThreadComment } from "./CommentThread";

type Posts = Awaited<ReturnType<typeof getPosts>>;
type Post = Posts[number];

const PostCard = ({
  post,
  profCurrentDbUID,
  dbUserId,
}: {
  post: Post;
  profCurrentDbUID?: string | null;
  dbUserId: string | null;
}) => {
  const showToast = useToast();
  const { data: session } = useSession();
  const user = session?.user;
  const activeUserId = profCurrentDbUID ?? dbUserId ?? user?.id ?? null;

  const [newComment, setNewComment] = useState("");
  const [localComments, setLocalComments] = useState<ThreadComment[]>(
    (post.comments ?? []) as ThreadComment[]
  );
  const [isCommenting, setIsCommenting] = useState(false);
  const [isLiking, setIsLiking] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showComments, setShowComments] = useState(false);

  const [hasLiked, setHasLiked] = useState(
    post.likes.some((like) => like.userId === activeUserId)
  );
  const [optimisticLikes, setOptimisticLikes] = useState(post._count.likes);

  const [hasBookmarked, setHasBookmarked] = useState(
    post.bookmarks?.some((b) => b.userId === activeUserId) ?? false
  );

  // Poll state
  const initialMyVote =
    post.poll?.votes.find((v) => v.userId === activeUserId)?.optionId ?? null;
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(
    initialMyVote
  );
  const [pollOptions, setPollOptions] = useState(
    post.poll?.options.map((o) => ({
      id: o.id,
      text: o.text,
      votes: o._count.votes,
    })) ?? []
  );

  const controls = useAnimation();
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });

  useEffect(() => {
    controls.start(isInView ? "visible" : "hidden");
  }, [isInView, controls]);

  const handleLike = async () => {
    if (isLiking) return;
    try {
      setIsLiking(true);
      setHasLiked((prev) => !prev);
      setOptimisticLikes((prev) => prev + (hasLiked ? -1 : 1));
      await toggleLike(post.id);
    } catch {
      setOptimisticLikes(post._count.likes);
      setHasLiked(post.likes.some((like) => like.userId === activeUserId));
    } finally {
      setIsLiking(false);
    }
  };

  const handleBookmark = async () => {
    if (!user) {
      showToast({ body: "Sign in to save posts", uniqueID: "bm-auth" });
      return;
    }
    const next = !hasBookmarked;
    setHasBookmarked(next);
    const res = await toggleBookmark(post.id);
    if (res.success) {
      showToast({
        body: next ? "Saved to bookmarks" : "Removed from bookmarks",
        uniqueID: "bm-ok",
      });
    }
  };

  const handleVote = async (optionId: string) => {
    if (!user || !post.poll) {
      showToast({ body: "Sign in to vote", uniqueID: "vote-auth" });
      return;
    }
    const prevVote = selectedOptionId;
    if (prevVote === optionId) return;

    setSelectedOptionId(optionId);
    setPollOptions((prev) =>
      prev.map((o) => {
        if (o.id === optionId) return { ...o, votes: o.votes + 1 };
        if (o.id === prevVote) return { ...o, votes: Math.max(0, o.votes - 1) };
        return o;
      })
    );

    const res = await votePoll(post.poll.id, optionId);
    if (!res.success) {
      showToast({ body: res.error || "Vote failed", uniqueID: "vote-err" });
    }
  };

  const handleAddComment = async () => {
    if (!newComment.trim() || isCommenting) return;
    try {
      setIsCommenting(true);
      const result = await createComment(post.id, newComment);
      if (result?.success && result.comment) {
        setLocalComments((prev) => [
          ...prev,
          { ...(result.comment as ThreadComment), replies: [] },
        ]);
        showToast({ body: "Comment posted", uniqueID: "comment-ok" });
        setNewComment("");
      }
    } catch {
      showToast({ body: "Failed to add comment", uniqueID: "comment-err" });
    } finally {
      setIsCommenting(false);
    }
  };

  const handleDeletePost = async () => {
    if (isDeleting) return;
    try {
      setIsDeleting(true);
      const result = await deletePost(post.id);
      if (result.success) {
        showToast({ body: "Post deleted", uniqueID: "delete-ok" });
      } else {
        throw new Error(result.error);
      }
    } catch {
      showToast({ body: "Failed to delete post", uniqueID: "delete-err" });
    } finally {
      setIsDeleting(false);
    }
  };

  const totalPollVotes = pollOptions.reduce((sum, o) => sum + o.votes, 0);

  return (
    <motion.div
      ref={ref}
      variants={{
        hidden: { opacity: 0, y: 40 },
        visible: { opacity: 1, y: 0 },
      }}
      initial="hidden"
      animate={controls}
      transition={{ duration: 0.35 }}
    >
      <Card variant="default" padding={5}>
        <VStack gap={4}>
          <HStack gap={3} align="start">
            <Link href={`/profile/${post.author.username}`}>
              <Avatar
                name={post.author.name ?? post.author.username}
                src={post.author.image ?? undefined}
                size="md"
              />
            </Link>

            <StackItem size="fill">
              <VStack gap={2}>
                <HStack justify="between" align="start">
                  <HStack gap={2} align="center" wrap="wrap">
                    <Link href={`/profile/${post.author.username}`}>
                      <Text weight="semibold" size="sm">
                        {post.author.name ?? post.author.username}
                      </Text>
                    </Link>
                    <Link href={`/profile/${post.author.username}`}>
                      <Text color="secondary" size="sm">
                        @{post.author.username}
                      </Text>
                    </Link>
                    <Text color="secondary" size="sm">
                      · {formatDistanceToNow(new Date(post.createdAt))} ago
                    </Text>
                    {post.visibility !== "PUBLIC" && (
                      <Badge variant="neutral" label={post.visibility} />
                    )}
                  </HStack>

                  {activeUserId === post.author.id && (
                    <DeleteAlertDialog
                      isDeleting={isDeleting}
                      onDelete={handleDeletePost}
                    />
                  )}
                </HStack>

                {post.content && <Text size="sm">{post.content}</Text>}

                {post.tags && post.tags.length > 0 && (
                  <HStack gap={1} wrap="wrap">
                    {post.tags.map((tag) => (
                      <Badge key={tag} variant="info" label={`#${tag}`} />
                    ))}
                  </HStack>
                )}
              </VStack>
            </StackItem>
          </HStack>

          <PostCardImageContainer post={{ image: post.image }} />

          {post.videoUrl && (
            <video
              src={post.videoUrl}
              controls
              preload="metadata"
              style={{
                width: "100%",
                maxHeight: 460,
                borderRadius: "var(--radius-md)",
                background: "black",
              }}
            />
          )}

          {post.poll && (
            <Card variant="muted" padding={4}>
              <VStack gap={3}>
                <HStack justify="between" align="center">
                  <Text weight="semibold" size="sm">
                    {post.poll.question}
                  </Text>
                  <Badge variant="neutral" label={`${totalPollVotes} votes`} />
                </HStack>

                <VStack gap={2}>
                  {pollOptions.map((opt) => {
                    const pct =
                      totalPollVotes > 0
                        ? Math.round((opt.votes / totalPollVotes) * 100)
                        : 0;
                    const isSelected = selectedOptionId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleVote(opt.id)}
                        style={{
                          position: "relative",
                          overflow: "hidden",
                          textAlign: "left",
                          padding: "10px 12px",
                          borderRadius: "var(--radius-sm)",
                          border: isSelected
                            ? "1px solid var(--color-accent-primary, #3b82f6)"
                            : "1px solid var(--color-border-subtle)",
                          background: "var(--color-bg-surface)",
                          cursor: "pointer",
                        }}
                      >
                        <div
                          style={{
                            position: "absolute",
                            inset: 0,
                            width: `${pct}%`,
                            background: isSelected
                              ? "rgba(59, 130, 246, 0.2)"
                              : "rgba(128, 128, 128, 0.14)",
                            transition: "width 0.25s ease",
                          }}
                        />
                        <HStack
                          justify="between"
                          align="center"
                          style={{ position: "relative" }}
                        >
                          <Text
                            size="sm"
                            weight={isSelected ? "semibold" : "normal"}
                          >
                            {opt.text}
                          </Text>
                          <Text size="2xs" color="secondary">
                            {pct}% ({opt.votes})
                          </Text>
                        </HStack>
                      </button>
                    );
                  })}
                </VStack>
              </VStack>
            </Card>
          )}

          <HStack justify="between" align="center">
            <HStack gap={2} align="center">
              {user ? (
                <Button
                  label={`${optimisticLikes}`}
                  variant="ghost"
                  size="sm"
                  icon={
                    <Icon
                      icon={hasLiked ? HeartSolidIcon : HeartIcon}
                      size="sm"
                    />
                  }
                  onClick={handleLike}
                />
              ) : (
                <Button
                  label={`${optimisticLikes}`}
                  href="/sign-in"
                  as={Link}
                  variant="ghost"
                  size="sm"
                  icon={<Icon icon={HeartIcon} size="sm" />}
                />
              )}

              <Button
                label={`${post._count.comments}`}
                variant="ghost"
                size="sm"
                icon={<Icon icon={ChatBubbleOvalLeftIcon} size="sm" />}
                onClick={() => setShowComments((prev) => !prev)}
              />
            </HStack>

            <HStack gap={1} align="center">
              <Button
                label="Bookmark"
                variant="ghost"
                size="sm"
                isIconOnly
                icon={
                  <Icon
                    icon={hasBookmarked ? BookmarkSolidIcon : BookmarkIcon}
                    size="sm"
                  />
                }
                onClick={handleBookmark}
              />
              <Button
                label="Share"
                variant="ghost"
                size="sm"
                isIconOnly
                icon={<Icon icon={ShareIcon} size="sm" />}
                onClick={() => {
                  navigator.clipboard?.writeText(
                    `${window.location.origin}/profile/${post.author.username}`
                  );
                  showToast({ body: "Link copied", uniqueID: "share-ok" });
                }}
              />
            </HStack>
          </HStack>

          {showComments && (
            <VStack gap={4}>
              <Divider />

              {user ? (
                <HStack gap={3} align="start">
                  <Avatar
                    name={user.name ?? "User"}
                    src={user.image ?? undefined}
                    size="sm"
                  />
                  <StackItem size="fill">
                    <VStack gap={2}>
                      <TextArea
                        label="Write a comment"
                        isLabelHidden
                        placeholder="Add a comment..."
                        value={newComment}
                        onChange={setNewComment}
                        rows={2}
                      />
                      <HStack justify="end">
                        <Button
                          label={isCommenting ? "Posting..." : "Comment"}
                          variant="primary"
                          size="sm"
                          isLoading={isCommenting}
                          isDisabled={!newComment.trim() || isCommenting}
                          icon={<Icon icon={PaperAirplaneIcon} size="sm" />}
                          onClick={handleAddComment}
                        />
                      </HStack>
                    </VStack>
                  </StackItem>
                </HStack>
              ) : (
                <Card variant="muted" padding={3}>
                  <HStack justify="center">
                    <Button
                      label="Sign in to comment"
                      href="/sign-in"
                      as={Link}
                      variant="secondary"
                      size="sm"
                      icon={
                        <Icon icon={ArrowRightEndOnRectangleIcon} size="sm" />
                      }
                    />
                  </HStack>
                </Card>
              )}

              <CommentThread
                comments={localComments}
                postId={post.id}
                currentUserId={activeUserId}
              />
            </VStack>
          )}
        </VStack>
      </Card>
    </motion.div>
  );
};

export default PostCard;
