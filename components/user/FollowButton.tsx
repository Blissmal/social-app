"use client";

import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { useToast } from "@astryxdesign/core/Toast";
import { toggleFollow } from "@/actions/user.action";

function FollowButton({ userId }: { userId: string }) {
  const showToast = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleFollow = async () => {
    setIsLoading(true);
    try {
      await toggleFollow(userId);
      showToast({ body: "User followed successfully", uniqueID: "follow-ok" });
    } catch {
      showToast({ body: "Error following user", uniqueID: "follow-err" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button
      label={isLoading ? "Following..." : "Follow"}
      size="sm"
      variant="secondary"
      isLoading={isLoading}
      onClick={handleFollow}
    />
  );
}

export default FollowButton;
