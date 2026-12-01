"use client";

import {
  createComment,
  deletePost,
  getPosts,
  toggleLike,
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
} from "@heroicons/react/24/outline";
import { HeartIcon as HeartSolidIcon } from "@heroicons/react/24/solid";
import { motion, useAnimation, useInView } from "framer-motion";
import { Card } from "@astryxdesign/core/Card";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Text } from "@astryxdesign/core/Text";
import { Icon } from "@astryxdesign/core/Icon";
import { Divider } from "@astryxdesign/core/Divider";
import { VStack, HStack, StackItem } from "@astryxdesign/core/Layout";
import { useToast } from "@astryxdesign/core/Toast";
import { DeleteAlertDialog } from "./DeleteAlertDialog";
import PostCardImageContainer from "./PostCardImageContainer";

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
  const [newComment, setNewComment] = useState("");
  const [isCommenting, setIsCommenting] = useState(false);
  const [isLiking, setIsLiking] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [hasLiked, setHasLiked] = useState(
    post.likes.some(
      (like) => like.userId === (profCurrentDbUID ? profCurrentDbUID : dbUserId)
    )
  );
  const [optimisticLikes, setOptimisticLikes] = useState(post._count.likes);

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
      setHasLiked(
        post.likes.some(
          (like) =>
            like.userId === (profCurrentDbUID ? profCurrentDbUID : dbUserId)
        )
      );
    } finally {
      setIsLiking(false);
    }
  };

  const handleAddComment = async () => {
    if (!newComment.trim() || isCommenting) return;
    try {
      setIsCommenting(true);
      const result = await createComment(post.id, newComment);
      if (result?.success) {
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

  return (
    <motion.div
      ref={ref}
      variants={{
        hidden: { opacity: 0, y: 60 },
        visible: { opacity: 1, y: 0 },
      }}
      initial="hidden"
      animate={controls}
      transition={{ duration: 0.45 }}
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
                  </HStack>

                  {(profCurrentDbUID ? profCurrentDbUID : dbUserId) ===
                    post.author.id && (
                    <DeleteAlertDialog
                      isDeleting={isDeleting}
                      onDelete={handleDeletePost}
                    />
                  )}
                </HStack>

                {post.content && <Text size="sm">{post.content}</Text>}
              </VStack>
            </StackItem>
          </HStack>

          <PostCardImageContainer post={{ image: post.image }} />

          <HStack gap={3} align="center">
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
              label={`${post.comments.length}`}
              variant="ghost"
              size="sm"
              icon={<Icon icon={ChatBubbleOvalLeftIcon} size="sm" />}
              onClick={() => setShowComments((prev) => !prev)}
            />
          </HStack>

          {showComments && (
            <VStack gap={3}>
              <Divider />
              {post.comments.map((comment) => (
                <HStack key={comment.id} gap={3} align="start">
                  <Avatar
                    name={comment.author.name ?? comment.author.username}
                    src={comment.author.image ?? undefined}
                    size="sm"
                  />
                  <StackItem size="fill">
                    <VStack gap={1}>
                      <HStack gap={2} align="center" wrap="wrap">
                        <Text weight="semibold" size="sm">
                          {comment.author.name ?? comment.author.username}
                        </Text>
                        <Text color="secondary" size="2xs">
                          @{comment.author.username} ·{" "}
                          {formatDistanceToNow(new Date(comment.createdAt))} ago
                        </Text>
                      </HStack>
                      <Text size="sm">{comment.content}</Text>
                    </VStack>
                  </StackItem>
                </HStack>
              ))}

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
                        placeholder="Write a comment..."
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
            </VStack>
          )}
        </VStack>
      </Card>
    </motion.div>
  );
};

export default PostCard;
