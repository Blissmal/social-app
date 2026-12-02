import Sidebar from "@/components/chat/ChatSideBar";
import SidebarSkeleton from "@/components/ui/skeletons/SidebarSkeleton";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { HStack } from "@astryxdesign/core/Layout";
import { ReactNode, Suspense } from "react";

const ChatLayout = ({ children }: { children: ReactNode }) => {
  return (
    <Card
      variant="default"
      padding={0}
      style={{
        height: "calc(100dvh - 120px)",
        minHeight: 520,
        overflow: "hidden",
      }}
    >
      <HStack height="100%" align="stretch">
        <Suspense fallback={<SidebarSkeleton />}>
          <Sidebar />
        </Suspense>
        <Divider orientation="vertical" />
        {children}
      </HStack>
    </Card>
  );
};

export default ChatLayout;
