"use client";

import { useEffect, useState, useCallback } from "react";
import {
  getNotifications,
  markNotificationsAsRead,
} from "@/actions/notification.action";
import { useSession } from "@/lib/auth-client";
import { NotificationsSkeleton } from "@/components/user/NotificationSkeleton";
import { Card } from "@astryxdesign/core/Card";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Divider } from "@astryxdesign/core/Divider";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Heading, Text } from "@astryxdesign/core/Text";
import { VStack, HStack, StackItem } from "@astryxdesign/core/Layout";
import { useToast } from "@astryxdesign/core/Toast";
import { formatDistanceToNow } from "date-fns";
import {
  HeartIcon,
  ChatBubbleOvalLeftIcon,
  UserPlusIcon,
  BellIcon,
} from "@heroicons/react/24/outline";
import { motion, AnimatePresence } from "framer-motion";
import { useNotificationsPusher } from "@/hooks/useNotificationsPusher";

type Notifications = Awaited<ReturnType<typeof getNotifications>>;
type Notification = Notifications[number];

const getNotificationIcon = (type: string) => {
  switch (type) {
    case "LIKE":
      return <Icon icon={HeartIcon} size="sm" />;
    case "COMMENT":
    case "MESSAGE":
      return <Icon icon={ChatBubbleOvalLeftIcon} size="sm" />;
    case "FOLLOW":
      return <Icon icon={UserPlusIcon} size="sm" />;
    default:
      return <Icon icon={BellIcon} size="sm" />;
  }
};

const NotificationsPage = () => {
  const showToast = useToast();
  const { data: session } = useSession();
  const userId = session?.user?.id ?? null;
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchNotifications = async () => {
      setIsLoading(true);
      try {
        const data = await getNotifications();
        setNotifications(data);

        const unreadIds = data.filter((n) => !n.read).map((n) => n.id);
        if (unreadIds.length > 0) await markNotificationsAsRead(unreadIds);
      } catch {
        showToast({
          body: "Failed to fetch notifications",
          uniqueID: "notif-err",
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchNotifications();
  }, [showToast]);

  const handleNewNotification = useCallback((notification: Notification) => {
    setNotifications((prev) => {
      if (prev.some((n) => n.id === notification.id)) return prev;
      return [notification, ...prev];
    });
  }, []);

  useNotificationsPusher(userId || "", handleNewNotification);

  if (isLoading) return <NotificationsSkeleton />;

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <Card variant="default" padding={5}>
      <VStack gap={4}>
        <HStack justify="between" align="center">
          <Heading level={1}>Notifications</Heading>
          <Badge variant="neutral" label={`${unreadCount} unread`} />
        </HStack>

        <Divider />

        <AnimatePresence>
          {notifications.length === 0 ? (
            <EmptyState
              title="No notifications yet"
              description="Likes, comments, follows, and messages will appear here."
              icon={<Icon icon={BellIcon} size="lg" />}
              isCompact
            />
          ) : (
            <VStack gap={3}>
              {notifications.map((notification, index) => {
                const isGroupMessage = Boolean(notification.message?.groupId);
                return (
                  <motion.div
                    key={notification.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.25, delay: index * 0.03 }}
                  >
                    <Card
                      variant={notification.read ? "transparent" : "muted"}
                      padding={3}
                    >
                      <HStack gap={3} align="start">
                        <Avatar
                          name={
                            notification.creator.name ??
                            notification.creator.username
                          }
                          src={notification.creator.image ?? undefined}
                          size="md"
                        />
                        <StackItem size="fill">
                          <VStack gap={1}>
                            <HStack gap={2} align="center" wrap="wrap">
                              {getNotificationIcon(notification.type)}
                              <Text weight="semibold" size="sm">
                                {notification.creator.name ??
                                  notification.creator.username}
                              </Text>
                              <Text size="sm" color="secondary">
                                {isGroupMessage
                                  ? `sent a message in ${notification.message?.group?.name}`
                                  : notification.type === "FOLLOW"
                                    ? "started following you"
                                    : notification.type === "LIKE"
                                      ? "liked your post"
                                      : notification.type === "COMMENT"
                                        ? "commented on your post"
                                        : "sent you a message"}
                              </Text>
                            </HStack>

                            {notification.type === "MESSAGE" &&
                              notification.message && (
                                <Card variant="default" padding={2}>
                                  <Text size="sm" color="secondary">
                                    {notification.message.text}
                                  </Text>
                                </Card>
                              )}

                            <Text color="secondary" size="2xs">
                              {formatDistanceToNow(
                                new Date(notification.createdAt),
                                { addSuffix: true }
                              )}
                            </Text>
                          </VStack>
                        </StackItem>
                      </HStack>
                    </Card>
                  </motion.div>
                );
              })}
            </VStack>
          )}
        </AnimatePresence>
      </VStack>
    </Card>
  );
};

export default NotificationsPage;
