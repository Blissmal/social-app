"use client";

import { useSession } from "@/lib/auth-client";
import { useRef, useState, type ChangeEvent } from "react";
import {
  PhotoIcon,
  VideoCameraIcon,
  ChartBarIcon,
  PaperAirplaneIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { createPost } from "@/actions/post.action";
import { useToast } from "@astryxdesign/core/Toast";
import { Card } from "@astryxdesign/core/Card";
import { Avatar } from "@astryxdesign/core/Avatar";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Badge } from "@astryxdesign/core/Badge";
import { Divider } from "@astryxdesign/core/Divider";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { VStack, HStack, StackItem } from "@astryxdesign/core/Layout";
import { useUploadThing } from "@/lib/uploadthing";
import {
  ImageCropperModal,
  type AspectPreset,
} from "./ImageCropperModal";

type ComposerMode = "text" | "photo" | "video" | "poll";

function CreatePost() {
  const showToast = useToast();
  const { data: session } = useSession();
  const user = session?.user;

  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<ComposerMode>("text");
  const [content, setContent] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [visibility, setVisibility] = useState<"PUBLIC" | "FOLLOWERS" | "PRIVATE">("PUBLIC");

  const [imageUrl, setImageUrl] = useState("");
  const [mediaAspect, setMediaAspect] = useState<AspectPreset>("original");
  const [rawImageFile, setRawImageFile] = useState<File | null>(null);
  const [isCropOpen, setIsCropOpen] = useState(false);

  const [videoUrl, setVideoUrl] = useState("");

  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState(["", ""]);
  const [isPosting, setIsPosting] = useState(false);

  const { startUpload: uploadImage, isUploading: isUploadingImg } =
    useUploadThing("postImage");
  const { startUpload: uploadVideo, isUploading: isUploadingVid } =
    useUploadThing("postVideo");

  const uploadFileWithFallback = async (
    file: File,
    kind: "image" | "video"
  ): Promise<string> => {
    try {
      const res =
        kind === "image"
          ? await uploadImage([file])
          : await uploadVideo([file]);
      const url = res?.[0]?.ufsUrl || res?.[0]?.url;
      if (url) return url;
    } catch {
      // Fallback to Cloudinary route if configured
    }
    const fd = new FormData();
    fd.append("file", file);
    const cloudRes = await fetch("/api/upload/cloudinary", {
      method: "POST",
      body: fd,
    });
    if (cloudRes.ok) {
      const data = await cloudRes.json();
      if (data.url) return data.url;
    }
    throw new Error("Media upload failed (check UploadThing or Cloudinary env)");
  };

  const handleImagePick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setRawImageFile(file);
    setIsCropOpen(true);
  };

  const handleCropConfirm = async (croppedFile: File, aspect: AspectPreset) => {
    setIsCropOpen(false);
    setMediaAspect(aspect);
    try {
      const url = await uploadFileWithFallback(croppedFile, "image");
      setImageUrl(url);
      setMode("photo");
      showToast({ body: "Image cropped & uploaded", uniqueID: "img-ok" });
    } catch (err) {
      showToast({
        body: err instanceof Error ? err.message : "Image upload failed",
        uniqueID: "img-err",
      });
    }
  };

  const handleVideoPick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    try {
      const url = await uploadFileWithFallback(file, "video");
      setVideoUrl(url);
      setMode("video");
      showToast({ body: "Video uploaded", uniqueID: "vid-ok" });
    } catch (err) {
      showToast({
        body: err instanceof Error ? err.message : "Video upload failed",
        uniqueID: "vid-err",
      });
    }
  };

  const handleSubmit = async () => {
    const validPollOptions = pollOptions.map((o) => o.trim()).filter(Boolean);
    const hasPoll =
      mode === "poll" && pollQuestion.trim() && validPollOptions.length >= 2;
    if (!content.trim() && !imageUrl && !videoUrl && !hasPoll) return;

    setIsPosting(true);
    try {
      const tags = tagsText
        .split(/[\s,]+/)
        .map((t) => t.trim())
        .filter(Boolean);

      const result = await createPost({
        content,
        image: imageUrl || undefined,
        videoUrl: videoUrl || undefined,
        mediaAspect,
        visibility,
        tags,
        ...(hasPoll
          ? {
              poll: {
                question: pollQuestion,
                options: validPollOptions,
                expiresHours: 48,
              },
            }
          : {}),
      });

      if (result?.success) {
        setContent("");
        setTagsText("");
        setImageUrl("");
        setVideoUrl("");
        setPollQuestion("");
        setPollOptions(["", ""]);
        setMode("text");
        showToast({ body: "Post published!", uniqueID: "post-ok" });
      } else {
        showToast({
          body: result?.error || "Failed to create post",
          uniqueID: "post-err",
        });
      }
    } finally {
      setIsPosting(false);
    }
  };

  const isBusy = isPosting || isUploadingImg || isUploadingVid;

  return (
    <Card variant="default" padding={5}>
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        style={{ display: "none" }}
        onChange={handleImagePick}
      />
      <input
        ref={videoInputRef}
        type="file"
        accept="video/*"
        style={{ display: "none" }}
        onChange={handleVideoPick}
      />

      <VStack gap={4}>
        <HStack justify="between" align="center" wrap="wrap" gap={2}>
          <SegmentedControl
            label="Post type"
            size="sm"
            value={mode}
            onChange={(v) => setMode(v as ComposerMode)}
          >
            <SegmentedControlItem value="text" label="Post" />
            <SegmentedControlItem value="photo" label="Photo" />
            <SegmentedControlItem value="video" label="Video" />
            <SegmentedControlItem value="poll" label="Poll" />
          </SegmentedControl>

          <SegmentedControl
            label="Visibility"
            size="sm"
            value={visibility}
            onChange={(v) =>
              setVisibility(v as "PUBLIC" | "FOLLOWERS" | "PRIVATE")
            }
          >
            <SegmentedControlItem value="PUBLIC" label="Public" />
            <SegmentedControlItem value="FOLLOWERS" label="Followers" />
            <SegmentedControlItem value="PRIVATE" label="Private" />
          </SegmentedControl>
        </HStack>

        <HStack gap={3} align="start">
          <Avatar
            name={user?.name ?? "User"}
            src={user?.image ?? undefined}
            size="md"
          />
          <StackItem size="fill">
            <VStack gap={3}>
              <TextArea
                label="Create a post"
                isLabelHidden
                placeholder="Share an update, media, or start a poll..."
                value={content}
                onChange={setContent}
                isDisabled={isBusy}
                rows={3}
              />
              <TextInput
                label="Tags"
                isLabelHidden
                value={tagsText}
                onChange={setTagsText}
                placeholder="Tags: #design #nextjs #social"
                size="sm"
              />
            </VStack>
          </StackItem>
        </HStack>

        {/* Image Preview + Re-crop */}
        {(mode === "photo" || imageUrl) && (
          <Card variant="muted" padding={3}>
            <VStack gap={2}>
              {imageUrl ? (
                <>
                  <HStack justify="between" align="center">
                    <Badge variant="info" label={`Aspect: ${mediaAspect}`} />
                    <Button
                      label="Remove image"
                      variant="ghost"
                      size="sm"
                      isIconOnly
                      icon={<Icon icon={XMarkIcon} size="sm" />}
                      onClick={() => setImageUrl("")}
                    />
                  </HStack>
                  <img
                    src={imageUrl}
                    alt="Upload preview"
                    style={{
                      width: "100%",
                      maxHeight: 340,
                      objectFit: "cover",
                      borderRadius: "var(--radius-md)",
                    }}
                  />
                </>
              ) : (
                <HStack justify="between" align="center">
                  <Text color="secondary" size="sm">
                    Select an image to check aspect ratio &amp; crop before posting.
                  </Text>
                  <Button
                    label={isUploadingImg ? "Uploading..." : "Choose Image"}
                    variant="secondary"
                    size="sm"
                    isLoading={isUploadingImg}
                    icon={<Icon icon={PhotoIcon} size="sm" />}
                    onClick={() => imageInputRef.current?.click()}
                  />
                </HStack>
              )}
            </VStack>
          </Card>
        )}

        {/* Video Preview */}
        {(mode === "video" || videoUrl) && (
          <Card variant="muted" padding={3}>
            <VStack gap={2}>
              {videoUrl ? (
                <>
                  <HStack justify="between" align="center">
                    <Badge variant="purple" label="Video attached" />
                    <Button
                      label="Remove video"
                      variant="ghost"
                      size="sm"
                      isIconOnly
                      icon={<Icon icon={XMarkIcon} size="sm" />}
                      onClick={() => setVideoUrl("")}
                    />
                  </HStack>
                  <video
                    src={videoUrl}
                    controls
                    style={{
                      width: "100%",
                      maxHeight: 340,
                      borderRadius: "var(--radius-md)",
                    }}
                  />
                </>
              ) : (
                <HStack justify="between" align="center" wrap="wrap" gap={2}>
                  <Text color="secondary" size="sm">
                    Upload an MP4/WebM video (up to 32MB) or paste a video URL.
                  </Text>
                  <Button
                    label={isUploadingVid ? "Uploading..." : "Choose Video"}
                    variant="secondary"
                    size="sm"
                    isLoading={isUploadingVid}
                    icon={<Icon icon={VideoCameraIcon} size="sm" />}
                    onClick={() => videoInputRef.current?.click()}
                  />
                </HStack>
              )}
            </VStack>
          </Card>
        )}

        {/* Poll Builder */}
        {mode === "poll" && (
          <Card variant="muted" padding={4}>
            <VStack gap={3}>
              <TextInput
                label="Poll Question"
                value={pollQuestion}
                onChange={setPollQuestion}
                placeholder="Ask the community a question..."
              />
              {pollOptions.map((opt, idx) => (
                <TextInput
                  key={idx}
                  label={`Option ${idx + 1}`}
                  value={opt}
                  onChange={(val) =>
                    setPollOptions((prev) =>
                      prev.map((o, i) => (i === idx ? val : o))
                    )
                  }
                  placeholder={`Choice ${idx + 1}`}
                />
              ))}
              {pollOptions.length < 5 && (
                <Button
                  label="Add Option"
                  variant="ghost"
                  size="sm"
                  onClick={() => setPollOptions((prev) => [...prev, ""])}
                />
              )}
            </VStack>
          </Card>
        )}

        <Divider />

        <HStack justify="between" align="center" wrap="wrap" gap={2}>
          <HStack gap={1}>
            <Button
              label="Photo"
              variant="ghost"
              size="sm"
              isDisabled={isBusy}
              icon={<Icon icon={PhotoIcon} size="sm" />}
              onClick={() => imageInputRef.current?.click()}
            />
            <Button
              label="Video"
              variant="ghost"
              size="sm"
              isDisabled={isBusy}
              icon={<Icon icon={VideoCameraIcon} size="sm" />}
              onClick={() => videoInputRef.current?.click()}
            />
            <Button
              label="Poll"
              variant="ghost"
              size="sm"
              isDisabled={isBusy}
              icon={<Icon icon={ChartBarIcon} size="sm" />}
              onClick={() => setMode("poll")}
            />
          </HStack>

          <Button
            label={isPosting ? "Publishing..." : "Publish"}
            variant="primary"
            size="sm"
            isLoading={isPosting}
            isDisabled={isBusy}
            icon={<Icon icon={PaperAirplaneIcon} size="sm" />}
            onClick={handleSubmit}
          />
        </HStack>
      </VStack>

      <ImageCropperModal
        file={rawImageFile}
        isOpen={isCropOpen}
        onClose={() => setIsCropOpen(false)}
        onConfirm={handleCropConfirm}
      />
    </Card>
  );
}

export default CreatePost;
