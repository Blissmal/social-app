"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useMediaQuery } from "@astryxdesign/core/hooks";
import {
  VStack,
  HStack,
  StackItem,
  Layout,
  LayoutContent,
  LayoutHeader,
  LayoutPanel,
} from "@astryxdesign/core/Layout";
import { Grid } from "@astryxdesign/core/Grid";
import { List, ListItem } from "@astryxdesign/core/List";
import { Card } from "@astryxdesign/core/Card";
import { Badge } from "@astryxdesign/core/Badge";
import { Text, Heading } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { Typeahead, type SearchableItem, type SearchSource } from "@astryxdesign/core/Typeahead";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { useToast } from "@astryxdesign/core/Toast";
import { MagnifyingGlassIcon as SearchIcon } from "@heroicons/react/24/outline";
import { formatDistanceToNow } from "date-fns";
import {
  getMySettingsData,
  updateProfileSettings,
  updateUsername,
  updateUserRules,
  type UserRules,
} from "@/actions/settings.action";

type SectionKey = "Profile" | "Account" | "Rules & Privacy" | "Post History" | "Saved";

const NAV_ITEMS: SectionKey[] = [
  "Profile",
  "Account",
  "Rules & Privacy",
  "Post History",
  "Saved",
];

const SETTINGS_ITEMS: (SearchableItem & { section: SectionKey })[] = [
  { id: "1", label: "Display Name & Bio", section: "Profile" },
  { id: "2", label: "Location & Website", section: "Profile" },
  { id: "3", label: "Change Username (once per 24h)", section: "Account" },
  { id: "4", label: "Allow Comments & Messages", section: "Rules & Privacy" },
  { id: "5", label: "Online Status Visibility", section: "Rules & Privacy" },
  { id: "6", label: "Custom Profile Rules", section: "Rules & Privacy" },
  { id: "7", label: "Post History & Analytics", section: "Post History" },
  { id: "8", label: "Saved Posts", section: "Saved" },
];

const settingsSearchSource: SearchSource<SearchableItem> = {
  search: (query: string) =>
    SETTINGS_ITEMS.filter((item) =>
      item.label.toLowerCase().includes(query.toLowerCase())
    ),
  bootstrap: () => SETTINGS_ITEMS,
};

type SettingsPayload = NonNullable<Awaited<ReturnType<typeof getMySettingsData>>>;

export default function SettingsPage() {
  const showToast = useToast();
  const isNarrow = useMediaQuery("(max-width: 768px)");

  const [activeNav, setActiveNav] = useState<SectionKey>("Profile");
  const [searchValue, setSearchValue] = useState<SearchableItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [data, setData] = useState<SettingsPayload | null>(null);
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [website, setWebsite] = useState("");
  const [username, setUsername] = useState("");
  const [rules, setRules] = useState<UserRules>({
    allowComments: true,
    allowMessagesFrom: "everyone",
    showOnlineStatus: true,
    defaultVisibility: "PUBLIC",
    customRules: "",
  });

  useEffect(() => {
    getMySettingsData()
      .then((res) => {
        if (!res) return;
        setData(res);
        setName(res.user.name ?? "");
        setBio(res.user.bio ?? "");
        setLocation(res.user.location ?? "");
        setWebsite(res.user.website ?? "");
        setUsername(res.user.username);
        setRules(res.user.rules);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const handleSaveProfile = async () => {
    setIsSaving(true);
    try {
      const res = await updateProfileSettings({ name, bio, location, website });
      if (res.success) {
        showToast({ body: "Profile updated", uniqueID: "settings-prof-ok" });
      } else {
        showToast({ body: res.error || "Update failed", uniqueID: "settings-prof-err" });
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveUsername = async () => {
    setIsSaving(true);
    try {
      const res = await updateUsername(username);
      if (res.success) {
        showToast({ body: `Username updated to @${res.username}`, uniqueID: "settings-un-ok" });
        const refreshed = await getMySettingsData();
        if (refreshed) setData(refreshed);
      } else {
        showToast({ body: res.error || "Cannot update username", uniqueID: "settings-un-err" });
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveRules = async () => {
    setIsSaving(true);
    try {
      const res = await updateUserRules(rules);
      if (res.success) {
        showToast({ body: "Rules & privacy preferences saved", uniqueID: "settings-rules-ok" });
      } else {
        showToast({ body: res.error || "Failed to save rules", uniqueID: "settings-rules-err" });
      }
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <Card variant="default" padding={6}>
        <Text color="secondary">Loading settings...</Text>
      </Card>
    );
  }

  if (!data) {
    return (
      <Card variant="default" padding={6}>
        <EmptyState
          title="Sign in required"
          description="Log in to manage your profile, username, rules, and post history."
          actions={
            <Button label="Sign In" href="/sign-in" variant="primary" />
          }
          isCompact
        />
      </Card>
    );
  }

  const lastUsernameChange = data.user.usernameUpdatedAt
    ? new Date(data.user.usernameUpdatedAt)
    : null;
  const canChangeUsername =
    !lastUsernameChange ||
    Date.now() - lastUsernameChange.getTime() >= 24 * 60 * 60 * 1000;

  return (
    <Layout
      height="auto"
      contentWidth={1200}
      header={
        <LayoutHeader hasDivider>
          <HStack vAlign="center" wrap="wrap" gap={3}>
            <StackItem size="fill">
              <Heading level={1}>Settings &amp; Studio</Heading>
            </StackItem>
            <Typeahead
              label="Search settings"
              isLabelHidden
              placeholder="Search settings..."
              searchSource={settingsSearchSource}
              value={searchValue}
              onChange={(item) => {
                setSearchValue(item);
                const match = SETTINGS_ITEMS.find((s) => s.id === item?.id);
                if (match) setActiveNav(match.section);
              }}
              hasEntriesOnFocus
              startIcon={SearchIcon}
            />
          </HStack>
        </LayoutHeader>
      }
      start={
        isNarrow ? undefined : (
          <LayoutPanel hasDivider={false} width={240} padding={2}>
            <List density="balanced">
              {NAV_ITEMS.map((item) => (
                <ListItem
                  key={item}
                  label={item}
                  isSelected={item === activeNav}
                  onClick={() => setActiveNav(item)}
                />
              ))}
            </List>
          </LayoutPanel>
        )
      }
    >
      <LayoutContent padding={6}>
        <VStack gap={6}>
          {isNarrow && (
            <SegmentedControl
              label="Settings section"
              value={activeNav}
              onChange={(v) => setActiveNav(v as SectionKey)}
            >
              {NAV_ITEMS.map((item) => (
                <SegmentedControlItem key={item} value={item} label={item} />
              ))}
            </SegmentedControl>
          )}

          {activeNav === "Profile" && (
            <Card variant="default" padding={6}>
              <VStack gap={5}>
                <HStack justify="between" align="center" wrap="wrap" gap={2}>
                  <VStack gap={1}>
                    <Heading level={2}>Public Profile</Heading>
                    <Text color="secondary" size="sm">
                      Customize how others see you across posts, comments, and chats.
                    </Text>
                  </VStack>
                  <Button
                    label="Preview Profile"
                    href={`/profile/${data.user.username}`}
                    as={Link}
                    variant="secondary"
                    size="sm"
                  />
                </HStack>

                <Divider />

                <Grid columns={{ minWidth: 240, repeat: "fit" }} gap={4}>
                  <TextInput
                    label="Full Name"
                    value={name}
                    onChange={setName}
                    placeholder="Your display name"
                  />
                  <TextInput
                    label="Location"
                    value={location}
                    onChange={setLocation}
                    placeholder="Nairobi, Kenya"
                  />
                </Grid>

                <TextInput
                  label="Website"
                  value={website}
                  onChange={setWebsite}
                  placeholder="https://portfolio.example.com"
                />

                <TextArea
                  label="Bio"
                  value={bio}
                  onChange={setBio}
                  placeholder="Tell people what you're building or interested in..."
                  rows={3}
                />

                <HStack justify="end">
                  <Button
                    label={isSaving ? "Saving..." : "Save Profile"}
                    variant="primary"
                    isLoading={isSaving}
                    onClick={handleSaveProfile}
                  />
                </HStack>
              </VStack>
            </Card>
          )}

          {activeNav === "Account" && (
            <Card variant="default" padding={6}>
              <VStack gap={5}>
                <VStack gap={1}>
                  <HStack gap={2} align="center">
                    <Heading level={2}>Username &amp; Account</Heading>
                    <Badge
                      variant={canChangeUsername ? "success" : "warning"}
                      label={
                        canChangeUsername
                          ? "Available to change"
                          : "24h cooldown active"
                      }
                    />
                  </HStack>
                  <Text color="secondary" size="sm">
                    Your username can be updated once every 24 hours.
                    {lastUsernameChange
                      ? ` Last updated ${formatDistanceToNow(lastUsernameChange, { addSuffix: true })}.`
                      : ""}
                  </Text>
                </VStack>

                <Divider />

                <Grid columns={{ minWidth: 240, repeat: "fit" }} gap={4}>
                  <TextInput
                    label="Username"
                    value={username}
                    onChange={setUsername}
                    isDisabled={!canChangeUsername}
                    disabledMessage="Username was updated within the last 24 hours"
                  />
                  <TextInput
                    label="Email"
                    value={data.user.email}
                    onChange={() => {}}
                    isReadOnly
                  />
                </Grid>

                <HStack justify="end">
                  <Button
                    label={isSaving ? "Updating..." : "Update Username"}
                    variant="primary"
                    isLoading={isSaving}
                    isDisabled={!canChangeUsername}
                    onClick={handleSaveUsername}
                  />
                </HStack>
              </VStack>
            </Card>
          )}

          {activeNav === "Rules & Privacy" && (
            <Card variant="default" padding={6}>
              <VStack gap={5}>
                <VStack gap={1}>
                  <Heading level={2}>Personal Rules &amp; Privacy</Heading>
                  <Text color="secondary" size="sm">
                    Set rules for your profile visitors, comments, and direct messages.
                  </Text>
                </VStack>

                <Divider />

                <CheckboxInput
                  label="Allow comments on my posts"
                  value={rules.allowComments}
                  onChange={(checked) =>
                    setRules((prev) => ({ ...prev, allowComments: checked }))
                  }
                />

                <CheckboxInput
                  label="Show my online status in real time"
                  value={rules.showOnlineStatus}
                  onChange={(checked) =>
                    setRules((prev) => ({ ...prev, showOnlineStatus: checked }))
                  }
                />

                <VStack gap={2}>
                  <Text weight="semibold" size="sm">
                    Who can message me
                  </Text>
                  <SegmentedControl
                    label="Who can message me"
                    value={rules.allowMessagesFrom}
                    onChange={(val) =>
                      setRules((prev) => ({
                        ...prev,
                        allowMessagesFrom: val as "everyone" | "followers",
                      }))
                    }
                  >
                    <SegmentedControlItem value="everyone" label="Everyone" />
                    <SegmentedControlItem value="followers" label="Followers only" />
                  </SegmentedControl>
                </VStack>

                <VStack gap={2}>
                  <Text weight="semibold" size="sm">
                    Default Post Visibility
                  </Text>
                  <SegmentedControl
                    label="Default post visibility"
                    value={rules.defaultVisibility}
                    onChange={(val) =>
                      setRules((prev) => ({
                        ...prev,
                        defaultVisibility: val as "PUBLIC" | "FOLLOWERS" | "PRIVATE",
                      }))
                    }
                  >
                    <SegmentedControlItem value="PUBLIC" label="Public" />
                    <SegmentedControlItem value="FOLLOWERS" label="Followers" />
                    <SegmentedControlItem value="PRIVATE" label="Only Me" />
                  </SegmentedControl>
                </VStack>

                <TextArea
                  label="Community & Profile Rules"
                  description="Displayed on your profile's Rules tab."
                  value={rules.customRules}
                  onChange={(val) =>
                    setRules((prev) => ({ ...prev, customRules: val }))
                  }
                  placeholder="e.g. Be respectful in replies. No spam links."
                  rows={4}
                />

                <HStack justify="end">
                  <Button
                    label={isSaving ? "Saving..." : "Save Rules"}
                    variant="primary"
                    isLoading={isSaving}
                    onClick={handleSaveRules}
                  />
                </HStack>
              </VStack>
            </Card>
          )}

          {activeNav === "Post History" && (
            <Card variant="default" padding={6}>
              <VStack gap={4}>
                <HStack justify="between" align="center">
                  <Heading level={2}>Post History</Heading>
                  <Badge variant="neutral" label={data.postHistory.length} />
                </HStack>
                <Divider />
                {data.postHistory.length === 0 ? (
                  <EmptyState
                    title="No posts yet"
                    description="Posts you create will appear here with engagement stats."
                    isCompact
                  />
                ) : (
                  <VStack gap={3}>
                    {data.postHistory.map((p) => (
                      <Card key={p.id} variant="muted" padding={4}>
                        <VStack gap={2}>
                          <HStack justify="between" align="center" wrap="wrap" gap={2}>
                            <Text color="secondary" size="2xs">
                              {formatDistanceToNow(new Date(p.createdAt), {
                                addSuffix: true,
                              })}{" "}
                              · {p.visibility}
                            </Text>
                            <HStack gap={2}>
                              <Badge variant="neutral" label={`${p._count.likes} likes`} />
                              <Badge variant="neutral" label={`${p._count.comments} comments`} />
                              {p.poll && <Badge variant="info" label="Poll" />}
                              {p.videoUrl && <Badge variant="purple" label="Video" />}
                            </HStack>
                          </HStack>
                          <Text size="sm">
                            {p.content || (p.poll ? p.poll.question : "Media post")}
                          </Text>
                        </VStack>
                      </Card>
                    ))}
                  </VStack>
                )}
              </VStack>
            </Card>
          )}

          {activeNav === "Saved" && (
            <Card variant="default" padding={6}>
              <VStack gap={4}>
                <HStack justify="between" align="center">
                  <Heading level={2}>Saved Posts</Heading>
                  <Badge variant="neutral" label={data.savedPosts.length} />
                </HStack>
                <Divider />
                {data.savedPosts.length === 0 ? (
                  <EmptyState
                    title="No saved posts"
                    description="Bookmark posts in your feed to revisit them here."
                    isCompact
                  />
                ) : (
                  <VStack gap={3}>
                    {data.savedPosts.map((p) => (
                      <Card key={p.id} variant="muted" padding={4}>
                        <VStack gap={1}>
                          <Text weight="semibold" size="sm">
                            {p.author.name ?? p.author.username} (@{p.author.username})
                          </Text>
                          <Text size="sm" color="secondary">
                            {p.content || "Media post"}
                          </Text>
                        </VStack>
                      </Card>
                    ))}
                  </VStack>
                )}
              </VStack>
            </Card>
          )}
        </VStack>
      </LayoutContent>
    </Layout>
  );
}
