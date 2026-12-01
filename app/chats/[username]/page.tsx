import ChatContainer from '@/components/chat/ChatContainer'
import MessageSkeleton from '@/components/ui/skeletons/MessageSkeleton'
import { prisma } from '@/lib/prisma';
import { Metadata } from 'next';
import React, { Suspense } from 'react'

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
  const { username: usernameOrGroupId } = await params;

  const groupChat = await prisma.groupChat.findFirst({
    where: { id: usernameOrGroupId },
    select: { name: true },
  });

  if (groupChat) {
    return {
      title: `Group Chat: ${groupChat.name} | socially`,
      description: `Join the conversation in the group "${groupChat.name}"`,
    };
  }

  return {
    title: `Chat with ${usernameOrGroupId} | socially`,
    description: `Start a conversation with ${usernameOrGroupId}`,
  };
}

const page = async ({ params }: { params: Promise<{ username: string }> }) => {
  const { username } = await params;
  return (
    <Suspense fallback={<MessageSkeleton />}>
      <ChatContainer username={username}/>
    </Suspense>
  )
}

export default page
