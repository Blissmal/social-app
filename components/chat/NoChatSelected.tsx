"use client";

import { Center } from "@astryxdesign/core/Center";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { ChatBubbleLeftRightIcon } from "@heroicons/react/24/outline";

const NoChatSelected = () => {
  return (
    <Center axis="both" height="100%" style={{ flex: 1, padding: 24 }}>
      <EmptyState
        title="Welcome to Socially Chat"
        description="Select a direct message or group from the sidebar to start chatting in real time."
        icon={<Icon icon={ChatBubbleLeftRightIcon} size="lg" />}
      />
    </Center>
  );
};

export default NoChatSelected;
