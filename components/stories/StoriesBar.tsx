"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { Card } from "@astryxdesign/core/Card";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Text, Heading } from "@astryxdesign/core/Text";
import { Icon } from "@astryxdesign/core/Icon";
import { useToast } from "@astryxdesign/core/Toast";
import {
  PlusIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  TrashIcon,
  EyeIcon,
} from "@heroicons/react/24/outline";
import { formatDistanceToNow } from "date-fns";
import { useSession } from "@/lib/auth-client";
import { useUploadThing } from "@/lib/uploadthing";
import {
  createStory,
  deleteStory,
  markStoryViewed,
} from "@/actions/story.action";

export interface StoryGroup {
  user: {
    id: string;
    name: string | null;
    username: string;
    image: string | null;
  };
  hasUnviewed: boolean;
  stories: Array<{
    id: string;
    mediaUrl: string | null;
    mediaType: string;
    caption: string | null;
    bgColor: string | null;
    createdAt: Date | string;
    expiresAt: Date | string;
    viewCount: number;
    viewedByMe: boolean;
  }>;
}

const STORY_COLORS = ["#1f2937", "#312e81", "#064e3b", "#7c2d12", "#4c1d95"];

export function StoriesBar({ initialGroups }: { initialGroups: StoryGroup[] }) {
  const showToast = useToast();
  const { data: session } = useSession();
  const currentUserId = session?.user?.id;
  const mediaInputRef = useRef<HTMLInputElement>(null);

  const [groups, setGroups] = useState<StoryGroup[]>(initialGroups);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [storyMode, setStoryMode] = useState<"TEXT" | "IMAGE" | "VIDEO">("TEXT");
  const [caption, setCaption] = useState("");
  const [bgColor, setBgColor] = useState(STORY_COLORS[0]);
  const [mediaUrl, setMediaUrl] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [viewerGroupIdx, setViewerGroupIdx] = useState<number | null>(null);
  const [viewerStoryIdx, setViewerStoryIdx] = useState(0);

  const { startUpload, isUploading } = useUploadThing("storyMedia");

  const handleMediaPick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    try {
      const res = await startUpload([file]);
      const url = res?.[0]?.ufsUrl || res?.[0]?.url;
      if (!url) throw new Error("Upload failed");
      setMediaUrl(url);
      setStoryMode(file.type.startsWith("video/") ? "VIDEO" : "IMAGE");
    } catch {
      showToast({ body: "Story media upload failed", uniqueID: "story-up-err" });
    }
  };

  const handleCreateStory = async () => {
    setIsSubmitting(true);
    try {
      const res = await createStory({
        mediaType: storyMode,
        mediaUrl: storyMode === "TEXT" ? undefined : mediaUrl,
        caption,
        bgColor,
      });
      if (!res.success || !res.story) {
        showToast({ body: res.error || "Failed to post story", uniqueID: "st-err" });
        return;
      }
      showToast({ body: "24h Status published!", uniqueID: "st-ok" });
      setIsCreateOpen(false);
      setCaption("");
      setMediaUrl("");
      // Optimistically prepend/merge
      if (session?.user) {
        const u = session.user as {
          id: string;
          name?: string | null;
          username?: string | null;
          image?: string | null;
        };
        const newItem = {
          id: res.story.id,
          mediaUrl: res.story.mediaUrl,
          mediaType: res.story.mediaType,
          caption: res.story.caption,
          bgColor: res.story.bgColor,
          createdAt: res.story.createdAt,
          expiresAt: res.story.expiresAt,
          viewCount: 0,
          viewedByMe: true,
        };
        setGroups((prev) => {
          const idx = prev.findIndex((g) => g.user.id === u.id);
          if (idx >= 0) {
            return prev.map((g, i) =>
              i === idx ? { ...g, stories: [...g.stories, newItem] } : g
            );
          }
          return [
            {
              user: {
                id: u.id,
                name: u.name ?? null,
                username: u.username ?? "you",
                image: u.image ?? null,
              },
              hasUnviewed: false,
              stories: [newItem],
            },
            ...prev,
          ];
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const openViewer = (gIdx: number) => {
    setViewerGroupIdx(gIdx);
    setViewerStoryIdx(0);
    const first = groups[gIdx]?.stories[0];
    if (first && currentUserId) {
      markStoryViewed(first.id);
    }
  };

  const activeGroup = viewerGroupIdx !== null ? groups[viewerGroupIdx] : null;
  const activeStory = activeGroup?.stories[viewerStoryIdx] ?? null;

  const stepStory = (delta: number) => {
    if (viewerGroupIdx === null || !activeGroup) return;
    const nextIdx = viewerStoryIdx + delta;
    if (nextIdx >= 0 && nextIdx < activeGroup.stories.length) {
      setViewerStoryIdx(nextIdx);
      markStoryViewed(activeGroup.stories[nextIdx].id);
    } else if (nextIdx >= activeGroup.stories.length) {
      if (viewerGroupIdx + 1 < groups.length) {
        openViewer(viewerGroupIdx + 1);
      } else {
        setViewerGroupIdx(null);
      }
    } else if (viewerGroupIdx - 1 >= 0) {
      openViewer(viewerGroupIdx - 1);
    }
  };

  const handleDeleteActive = async () => {
    if (!activeStory || viewerGroupIdx === null) return;
    const res = await deleteStory(activeStory.id);
    if (res.success) {
      showToast({ body: "Story deleted", uniqueID: "st-del" });
      setGroups((prev) =>
        prev
          .map((g, i) =>
            i === viewerGroupIdx
              ? {
                  ...g,
                  stories: g.stories.filter((s) => s.id !== activeStory.id),
                }
              : g
          )
          .filter((g) => g.stories.length > 0)
      );
      setViewerGroupIdx(null);
    }
  };

  if (!currentUserId && groups.length === 0) return null;

  return (
    <Card variant="default" padding={4}>
      <input
        ref={mediaInputRef}
        type="file"
        accept="image/*,video/*"
        style={{ display: "none" }}
        onChange={handleMediaPick}
      />

      <VStack gap={3}>
        <HStack justify="between" align="center">
          <Text weight="semibold" size="sm">
            24h Statuses
          </Text>
          <Badge variant="neutral" label={groups.length} />
        </HStack>

        <HStack gap={4} style={{ overflowX: "auto", paddingBottom: 4 }}>
          {currentUserId && (
            <VStack gap={1} align="center" style={{ minWidth: 68 }}>
              <Button
                label="Add Status"
                variant="secondary"
                size="lg"
                isIconOnly
                icon={<Icon icon={PlusIcon} size="md" />}
                onClick={() => setIsCreateOpen(true)}
              />
              <Text size="2xs" color="secondary">
                Add Status
              </Text>
            </VStack>
          )}

          {groups.map((group, idx) => (
            <button
              key={group.user.id}
              type="button"
              onClick={() => openViewer(idx)}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                padding: 0,
                minWidth: 68,
              }}
            >
              <VStack gap={1} align="center">
                <div
                  style={{
                    padding: 2,
                    borderRadius: "9999px",
                    border: group.hasUnviewed
                      ? "2px solid var(--color-accent-primary, #3b82f6)"
                      : "2px solid var(--color-border-subtle)",
                  }}
                >
                  <Avatar
                    name={group.user.name ?? group.user.username}
                    src={group.user.image ?? undefined}
                    size="lg"
                  />
                </div>
                <Text size="2xs" maxLines={1}>
                  @{group.user.username}
                </Text>
              </VStack>
            </button>
          ))}
        </HStack>
      </VStack>

      {/* Create 24h Status Dialog */}
      <Dialog isOpen={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogHeader title="Create 24-Hour Status" />
        <VStack gap={4} padding={4}>
          <SegmentedControl
            label="Status type"
            value={storyMode}
            onChange={(v) => setStoryMode(v as "TEXT" | "IMAGE" | "VIDEO")}
          >
            <SegmentedControlItem value="TEXT" label="Text" />
            <SegmentedControlItem value="IMAGE" label="Image" />
            <SegmentedControlItem value="VIDEO" label="Video" />
          </SegmentedControl>

          {storyMode !== "TEXT" && (
            <VStack gap={2}>
              <HStack gap={2}>
                <Button
                  label={isUploading ? "Uploading..." : "Upload Media"}
                  variant="secondary"
                  isLoading={isUploading}
                  onClick={() => mediaInputRef.current?.click()}
                />
                <div style={{ flex: 1 }}>
                  <TextInput
                    label="Or paste media URL"
                    isLabelHidden
                    value={mediaUrl}
                    onChange={setMediaUrl}
                    placeholder="https://..."
                  />
                </div>
              </HStack>
              {mediaUrl && storyMode === "IMAGE" && (
                <img
                  src={mediaUrl}
                  alt="Story preview"
                  style={{
                    width: "100%",
                    maxHeight: 240,
                    objectFit: "cover",
                    borderRadius: "var(--radius-md)",
                  }}
                />
              )}
              {mediaUrl && storyMode === "VIDEO" && (
                <video
                  src={mediaUrl}
                  controls
                  style={{
                    width: "100%",
                    maxHeight: 240,
                    borderRadius: "var(--radius-md)",
                  }}
                />
              )}
            </VStack>
          )}

          {storyMode === "TEXT" && (
            <HStack gap={2}>
              {STORY_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Color ${c}`}
                  onClick={() => setBgColor(c)}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: "9999px",
                    backgroundColor: c,
                    border:
                      bgColor === c ? "2px solid white" : "1px solid transparent",
                    cursor: "pointer",
                  }}
                />
              ))}
            </HStack>
          )}

          <TextArea
            label="Status text / caption"
            value={caption}
            onChange={setCaption}
            placeholder="Share a quick 24h update..."
            rows={3}
          />

          <HStack justify="end" gap={2}>
            <Button
              label="Cancel"
              variant="ghost"
              onClick={() => setIsCreateOpen(false)}
            />
            <Button
              label={isSubmitting ? "Publishing..." : "Publish Status"}
              variant="primary"
              isLoading={isSubmitting}
              onClick={handleCreateStory}
            />
          </HStack>
        </VStack>
      </Dialog>

      {/* Story Viewer Dialog */}
      <Dialog
        isOpen={viewerGroupIdx !== null && !!activeStory}
        onOpenChange={(open) => !open && setViewerGroupIdx(null)}
      >
        {activeGroup && activeStory && (
          <>
            <DialogHeader
              title={`@${activeGroup.user.username} · ${formatDistanceToNow(new Date(activeStory.createdAt), { addSuffix: true })}`}
            />
            <VStack gap={4} padding={4}>
              {/* Progress bars */}
              <HStack gap={1}>
                {activeGroup.stories.map((s, i) => (
                  <div
                    key={s.id}
                    style={{
                      flex: 1,
                      height: 3,
                      borderRadius: 2,
                      background:
                        i <= viewerStoryIdx
                          ? "var(--color-text-primary, #fff)"
                          : "var(--color-border-subtle, #444)",
                    }}
                  />
                ))}
              </HStack>

              {activeStory.mediaType === "IMAGE" && activeStory.mediaUrl && (
                <img
                  src={activeStory.mediaUrl}
                  alt={activeStory.caption ?? "Story"}
                  style={{
                    width: "100%",
                    maxHeight: 420,
                    objectFit: "contain",
                    borderRadius: "var(--radius-md)",
                  }}
                />
              )}

              {activeStory.mediaType === "VIDEO" && activeStory.mediaUrl && (
                <video
                  src={activeStory.mediaUrl}
                  controls
                  autoPlay
                  style={{
                    width: "100%",
                    maxHeight: 420,
                    borderRadius: "var(--radius-md)",
                  }}
                />
              )}

              {activeStory.mediaType === "TEXT" && (
                <Card
                  padding={8}
                  style={{
                    backgroundColor: activeStory.bgColor || "#1f2937",
                    minHeight: 220,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Heading level={2}>{activeStory.caption}</Heading>
                </Card>
              )}

              {activeStory.mediaType !== "TEXT" && activeStory.caption && (
                <Text size="sm">{activeStory.caption}</Text>
              )}

              <HStack justify="between" align="center">
                <HStack gap={2} align="center">
                  <Icon icon={EyeIcon} size="sm" />
                  <Text color="secondary" size="sm">
                    {activeStory.viewCount} views
                  </Text>
                </HStack>

                <HStack gap={2}>
                  {activeGroup.user.id === currentUserId && (
                    <Button
                      label="Delete"
                      variant="destructive"
                      size="sm"
                      icon={<Icon icon={TrashIcon} size="sm" />}
                      onClick={handleDeleteActive}
                    />
                  )}
                  <Button
                    label="Prev"
                    variant="secondary"
                    size="sm"
                    isIconOnly
                    icon={<Icon icon={ChevronLeftIcon} size="sm" />}
                    onClick={() => stepStory(-1)}
                  />
                  <Button
                    label="Next"
                    variant="secondary"
                    size="sm"
                    isIconOnly
                    icon={<Icon icon={ChevronRightIcon} size="sm" />}
                    onClick={() => stepStory(1)}
                  />
                </HStack>
              </HStack>
            </VStack>
          </>
        )}
      </Dialog>
    </Card>
  );
}
