"use client";

import { useSession } from "@/lib/auth-client";
import { useState } from "react";
import { PhotoIcon, PaperAirplaneIcon } from "@heroicons/react/24/outline";
import { createPost } from "@/actions/post.action";
import { useToast } from "@astryxdesign/core/Toast";
import { Card } from "@astryxdesign/core/Card";
import { Avatar } from "@astryxdesign/core/Avatar";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Divider } from "@astryxdesign/core/Divider";
import { VStack, HStack, StackItem } from "@astryxdesign/core/Layout";
import ImageUpload from "../h-utils/ImageUpload";

function CreatePost() {
  const showToast = useToast();
  const { data: session } = useSession();
  const user = session?.user;
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [isPosting, setIsPosting] = useState(false);
  const [showImageUpload, setShowImageUpload] = useState(false);

  const handleSubmit = async () => {
    if (!content.trim() && !imageUrl) return;

    setIsPosting(true);
    try {
      const result = await createPost(content, imageUrl);
      if (result?.success) {
        setContent("");
        setImageUrl("");
        setShowImageUpload(false);
        showToast({ body: "Post created successfully", uniqueID: "post-ok" });
      }
    } catch {
      showToast({ body: "Failed to create post", uniqueID: "post-err" });
    } finally {
      setIsPosting(false);
    }
  };

  return (
    <Card variant="default" padding={5}>
      <VStack gap={4}>
        <HStack gap={3} align="start">
          <Avatar
            name={user?.name ?? "User"}
            src={user?.image ?? undefined}
            size="md"
          />
          <StackItem size="fill">
            <TextArea
              label="Create a post"
              isLabelHidden
              placeholder="What's on your mind?"
              value={content}
              onChange={setContent}
              isDisabled={isPosting}
              rows={3}
            />
          </StackItem>
        </HStack>

        {(showImageUpload || imageUrl) && (
          <Card variant="muted" padding={3}>
            <ImageUpload
              endpoint="postImage"
              value={imageUrl}
              onChange={(url) => {
                setImageUrl(url);
                if (!url) setShowImageUpload(false);
              }}
            />
          </Card>
        )}

        <Divider />

        <HStack justify="between" align="center">
          <Button
            label="Photo"
            variant="ghost"
            size="sm"
            isDisabled={isPosting}
            icon={<Icon icon={PhotoIcon} size="sm" />}
            onClick={() => setShowImageUpload((prev) => !prev)}
          />
          <Button
            label={isPosting ? "Posting..." : "Post"}
            variant="primary"
            size="sm"
            isLoading={isPosting}
            isDisabled={(!content.trim() && !imageUrl) || isPosting}
            icon={<Icon icon={PaperAirplaneIcon} size="sm" />}
            onClick={handleSubmit}
          />
        </HStack>
      </VStack>
    </Card>
  );
}

export default CreatePost;
