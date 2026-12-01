"use client";

import { useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
  getProfileByUsername,
  getUserPosts,
} from "@/actions/profile.action";
import { toggleFollow } from "@/actions/user.action";
import { useSession } from "@/lib/auth-client";
import PostCard from "@/components/posts/PostCard";
import { Card } from "@astryxdesign/core/Card";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { Icon } from "@astryxdesign/core/Icon";
import { Heading, Text } from "@astryxdesign/core/Text";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { VStack, HStack, StackItem } from "@astryxdesign/core/Layout";
import { useToast } from "@astryxdesign/core/Toast";
import {
  CalendarIcon,
  Cog6ToothIcon,
  ChatBubbleLeftRightIcon,
  LinkIcon,
  MapPinIcon,
  ShieldCheckIcon,
} from "@heroicons/react/24/outline";

type User = Awaited<ReturnType<typeof getProfileByUsername>>;
type Posts = Awaited<ReturnType<typeof getUserPosts>>;

interface ProfilePageClientProps {
  user: NonNullable<User>;
  posts: Posts;
  profCurrentDbUID: string | null;
  likedPosts: Posts;
  isFollowing: boolean;
}

type ProfileTab = "posts" | "media" | "polls" | "likes" | "rules";

const ProfilePageClient = ({
  user,
  posts,
  profCurrentDbUID,
  likedPosts,
  isFollowing: initialIsFollowing,
}: ProfilePageClientProps) => {
  const showToast = useToast();
  const { data: session } = useSession();
  const currentUser = session?.user as
    | { id: string; email: string; username?: string | null }
    | undefined;

  const [activeTab, setActiveTab] = useState<ProfileTab>("posts");
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing);
  const [isUpdatingFollow, setIsUpdatingFollow] = useState(false);

  const handleFollow = async () => {
    if (!currentUser) return;
    try {
      setIsUpdatingFollow(true);
      await toggleFollow(user.id);
      setIsFollowing((p) => !p);
    } catch {
      showToast({
        body: "Failed to update follow status",
        uniqueID: "follow-err",
      });
    } finally {
      setIsUpdatingFollow(false);
    }
  };

  const isOwnProfile =
    currentUser?.id === user.id ||
    currentUser?.username === user.username ||
    currentUser?.email?.split("@")[0] === user.username;

  const formattedDate = format(new Date(user.createdAt), "MMMM yyyy");
  const mediaPosts = posts.filter((p) => Boolean(p.image || p.videoUrl));
  const pollPosts = posts.filter((p) => Boolean(p.poll));
  const rules = (user.rules as {
    allowComments?: boolean;
    allowMessagesFrom?: string;
    customRules?: string;
  } | null) ?? {};

  return (
    <VStack gap={6} style={{ maxWidth: 880, marginInline: "auto" }}>
      {/* Editorial Profile Header Card */}
      <Card variant="default" padding={6}>
        <VStack gap={5}>
          <HStack justify="between" align="start" wrap="wrap" gap={4}>
            <HStack gap={4} align="center" wrap="wrap">
              <Avatar
                name={user.name ?? user.username}
                src={user.image ?? undefined}
                size="lg"
              />
              <VStack gap={1}>
                <Heading level={1}>{user.name ?? user.username}</Heading>
                <Text color="secondary" size="sm">
                  @{user.username}
                </Text>
                {user.bio && <Text size="sm">{user.bio}</Text>}
              </VStack>
            </HStack>

            <HStack gap={2} align="center">
              {!currentUser ? (
                <Button
                  label="Sign in to Follow"
                  href="/sign-in"
                  as={Link}
                  variant="primary"
                  size="sm"
                />
              ) : isOwnProfile ? (
                <Button
                  label="Edit Profile & Rules"
                  href="/settings"
                  as={Link}
                  variant="secondary"
                  size="sm"
                  icon={<Icon icon={Cog6ToothIcon} size="sm" />}
                />
              ) : (
                <>
                  <Button
                    label={isFollowing ? "Unfollow" : "Follow"}
                    variant={isFollowing ? "secondary" : "primary"}
                    size="sm"
                    isLoading={isUpdatingFollow}
                    onClick={handleFollow}
                  />
                  <Button
                    label="Message"
                    href={`/chats/${user.username}`}
                    as={Link}
                    variant="secondary"
                    size="sm"
                    icon={<Icon icon={ChatBubbleLeftRightIcon} size="sm" />}
                  />
                </>
              )}
            </HStack>
          </HStack>

          <HStack gap={4} wrap="wrap">
            {user.location && (
              <HStack gap={1} align="center">
                <Icon icon={MapPinIcon} size="sm" />
                <Text color="secondary" size="sm">
                  {user.location}
                </Text>
              </HStack>
            )}
            {user.website && (
              <HStack gap={1} align="center">
                <Icon icon={LinkIcon} size="sm" />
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
              </HStack>
            )}
            <HStack gap={1} align="center">
              <Icon icon={CalendarIcon} size="sm" />
              <Text color="secondary" size="sm">
                Joined {formattedDate}
              </Text>
            </HStack>
          </HStack>

          <Divider />

          <HStack gap={6} wrap="wrap">
            <HStack gap={1} align="center">
              <Text weight="semibold">{user._count.posts}</Text>
              <Text color="secondary" size="sm">
                Posts
              </Text>
            </HStack>
            <HStack gap={1} align="center">
              <Text weight="semibold">{user._count.following}</Text>
              <Text color="secondary" size="sm">
                Following
              </Text>
            </HStack>
            <HStack gap={1} align="center">
              <Text weight="semibold">{user._count.followers}</Text>
              <Text color="secondary" size="sm">
                Followers
              </Text>
            </HStack>
          </HStack>
        </VStack>
      </Card>

      {/* Profile Content Tabs */}
      <SegmentedControl
        label="Profile sections"
        value={activeTab}
        onChange={(v) => setActiveTab(v as ProfileTab)}
      >
        <SegmentedControlItem value="posts" label={`Posts (${posts.length})`} />
        <SegmentedControlItem
          value="media"
          label={`Media (${mediaPosts.length})`}
        />
        <SegmentedControlItem
          value="polls"
          label={`Polls (${pollPosts.length})`}
        />
        <SegmentedControlItem
          value="likes"
          label={`Likes (${likedPosts.length})`}
        />
        <SegmentedControlItem value="rules" label="Rules" />
      </SegmentedControl>

      {activeTab === "posts" &&
        (posts.length > 0 ? (
          <VStack gap={4}>
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                profCurrentDbUID={profCurrentDbUID}
                dbUserId={profCurrentDbUID}
              />
            ))}
          </VStack>
        ) : (
          <Card variant="default" padding={6}>
            <EmptyState title="No posts yet" isCompact />
          </Card>
        ))}

      {activeTab === "media" &&
        (mediaPosts.length > 0 ? (
          <VStack gap={4}>
            {mediaPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                profCurrentDbUID={profCurrentDbUID}
                dbUserId={profCurrentDbUID}
              />
            ))}
          </VStack>
        ) : (
          <Card variant="default" padding={6}>
            <EmptyState
              title="No media posts"
              description="Images and videos shared by this user will appear here."
              isCompact
            />
          </Card>
        ))}

      {activeTab === "polls" &&
        (pollPosts.length > 0 ? (
          <VStack gap={4}>
            {pollPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                profCurrentDbUID={profCurrentDbUID}
                dbUserId={profCurrentDbUID}
              />
            ))}
          </VStack>
        ) : (
          <Card variant="default" padding={6}>
            <EmptyState title="No polls yet" isCompact />
          </Card>
        ))}

      {activeTab === "likes" &&
        (likedPosts.length > 0 ? (
          <VStack gap={4}>
            {likedPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                profCurrentDbUID={profCurrentDbUID}
                dbUserId={profCurrentDbUID}
              />
            ))}
          </VStack>
        ) : (
          <Card variant="default" padding={6}>
            <EmptyState title="No liked posts yet" isCompact />
          </Card>
        ))}

      {activeTab === "rules" && (
        <Card variant="default" padding={6}>
          <VStack gap={4}>
            <HStack gap={2} align="center">
              <Icon icon={ShieldCheckIcon} size="md" />
              <Heading level={2}>Profile Rules &amp; Preferences</Heading>
            </HStack>
            <Divider />
            <HStack gap={2} wrap="wrap">
              <Badge
                variant={rules.allowComments === false ? "warning" : "success"}
                label={
                  rules.allowComments === false
                    ? "Comments restricted"
                    : "Comments open"
                }
              />
              <Badge
                variant="info"
                label={`DMs: ${rules.allowMessagesFrom || "everyone"}`}
              />
            </HStack>
            <StackItem>
              <Text size="sm" color="secondary">
                {rules.customRules?.trim() ||
                  "No custom rules set by this user yet."}
              </Text>
            </StackItem>
          </VStack>
        </Card>
      )}
    </VStack>
  );
};

export default ProfilePageClient;
