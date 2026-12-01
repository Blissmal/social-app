import { getPosts } from "@/actions/post.action";
import { getActiveStories } from "@/actions/story.action";
import { getDbUserId } from "@/actions/user.action";
import Sidebar from "@/components/layout/Sidebar";
import CreatePost from "@/components/posts/CreatePost";
import PostCard from "@/components/posts/PostCard";
import { StoriesBar } from "@/components/stories/StoriesBar";
import WhoToFollow from "@/components/user/WhoToFollow";
import { getServerUser } from "@/lib/auth";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Card } from "@astryxdesign/core/Card";
import { Heading, Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";

export default async function Home() {
  const [user, posts, dbUserId, storyGroups] = await Promise.all([
    getServerUser(),
    getPosts(),
    getDbUserId(),
    getActiveStories(),
  ]);

  return (
    <div className="socially-feed-grid">
      <div className="hidden lg:block">
        <Sidebar />
      </div>

      <VStack gap={5}>
        <StoriesBar initialGroups={storyGroups} />

        {user ? (
          <CreatePost />
        ) : (
          <Card variant="muted" padding={5}>
            <HStack justify="between" align="center" wrap="wrap" gap={3}>
              <VStack gap={1}>
                <Heading level={3}>Join the conversation</Heading>
                <Text color="secondary" size="sm">
                  Sign in or create an account to post, like, comment, vote on polls, and chat.
                </Text>
              </VStack>
              <HStack gap={2}>
                <Button label="Sign In" href="/sign-in" variant="secondary" size="sm" />
                <Button label="Sign Up" href="/sign-up" variant="primary" size="sm" />
              </HStack>
            </HStack>
          </Card>
        )}

        {posts.length === 0 ? (
          <Card variant="default" padding={6}>
            <EmptyState
              title="No posts yet"
              description="Be the first to share an update with the community."
              isCompact
            />
          </Card>
        ) : (
          <VStack gap={4}>
            {posts.map((post) => (
              <PostCard key={post.id} post={post} dbUserId={dbUserId} />
            ))}
          </VStack>
        )}
      </VStack>

      <div className="hidden lg:block">
        <WhoToFollow />
      </div>
    </div>
  );
}
