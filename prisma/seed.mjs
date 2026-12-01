import { PrismaClient } from "@prisma/client";
import { hashPassword } from "better-auth/crypto";

const prisma = new PrismaClient();

async function connectWithRetry(retries = 3) {
  for (let i = 1; i <= retries; i++) {
    try {
      await prisma.$connect();
      return;
    } catch (err) {
      if (i === retries) throw err;
      console.log(`Waiting for Neon DB to wake up (attempt ${i}/${retries})...`);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

async function main() {
  await connectWithRetry();
  const passwordHash = await hashPassword("Password123!");

  const demoUsers = [
    {
      email: "amara.dev@socially.app",
      username: "amaradev",
      name: "Amara Okafor",
      bio: "Full-stack engineer building real-time web apps & design systems.",
      location: "Nairobi, Kenya",
      website: "https://amara.dev",
      online: true,
      rules: {
        allowComments: true,
        allowMessagesFrom: "everyone",
        showOnlineStatus: true,
        defaultVisibility: "PUBLIC",
        customRules:
          "Keep feedback constructive and share code snippets where helpful.",
      },
    },
    {
      email: "liam.design@socially.app",
      username: "liamdesign",
      name: "Liam Chen",
      bio: "Product designer obsessed with typography, motion, and Astryx UI.",
      location: "Kigali, Rwanda",
      website: "https://liamchen.design",
      online: true,
      rules: {
        allowComments: true,
        allowMessagesFrom: "everyone",
        showOnlineStatus: true,
        defaultVisibility: "PUBLIC",
        customRules: "Design critiques welcome!",
      },
    },
    {
      email: "zuri.ai@socially.app",
      username: "zuriai",
      name: "Zuri Mwangi",
      bio: "ML & RAG researcher | Python, FastAPI & local LLMs.",
      location: "Mombasa, Kenya",
      website: "https://zuriai.io",
      online: false,
      rules: {
        allowComments: true,
        allowMessagesFrom: "followers",
        showOnlineStatus: false,
        defaultVisibility: "PUBLIC",
        customRules: "Ask questions in public threads before DMing.",
      },
    },
  ];

  const createdUsers = [];
  for (const u of demoUsers) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {
        name: u.name,
        bio: u.bio,
        location: u.location,
        website: u.website,
        online: u.online,
        rules: u.rules,
      },
      create: u,
    });
    const hasCred = await prisma.account.findFirst({
      where: { userId: user.id, providerId: "credential" },
    });
    if (!hasCred) {
      await prisma.account.create({
        data: {
          accountId: user.id,
          providerId: "credential",
          userId: user.id,
          password: passwordHash,
        },
      });
    }
    createdUsers.push(user);
  }

  const primaryUser =
    (await prisma.user.findUnique({
      where: { email: "malutibethuel@gmail.com" },
    })) || createdUsers[0];

  const [amara, liam, zuri] = createdUsers;

  for (const [followerId, followingId] of [
    [amara.id, liam.id],
    [liam.id, amara.id],
    [zuri.id, amara.id],
    [amara.id, primaryUser.id],
    [liam.id, primaryUser.id],
  ]) {
    if (followerId === followingId) continue;
    await prisma.follows.upsert({
      where: { followerId_followingId: { followerId, followingId } },
      update: {},
      create: { followerId, followingId },
    });
  }

  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await prisma.story.createMany({
    data: [
      {
        userId: amara.id,
        mediaType: "TEXT",
        caption:
          "Shipping the new Astryx Neutral theme + threaded comments tonight!",
        bgColor: "#1f2937",
        expiresAt,
      },
      {
        userId: liam.id,
        mediaType: "TEXT",
        caption:
          "Which aspect ratio do you prefer for feed photos — 16:9 or 4:5?",
        bgColor: "#312e81",
        expiresAt,
      },
      {
        userId: zuri.id,
        mediaType: "IMAGE",
        mediaUrl:
          "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=900&auto=format&fit=crop",
        caption: "Late-night RAG pipeline benchmarks",
        expiresAt,
      },
    ],
  });

  const post1 = await prisma.post.create({
    data: {
      authorId: amara.id,
      content:
        "Just migrated our social feed to @astryxdesign/core with Better Auth + Pusher real-time presence. Curved YouTube-style comment threads are live too — try replying below!",
      tags: ["astryx", "nextjs", "betterauth", "design"],
      visibility: "PUBLIC",
    },
  });

  const post2 = await prisma.post.create({
    data: {
      authorId: liam.id,
      content: "Quick community poll for our next UI update:",
      tags: ["poll", "ui", "community"],
      visibility: "PUBLIC",
      poll: {
        create: {
          question: "Which feature should we highlight next on Socially?",
          expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
          options: {
            create: [
              { text: "Live Audio Spaces" },
              { text: "Custom Profile Themes" },
              { text: "AI Thread Summaries" },
              { text: "Collaborative Collections" },
            ],
          },
        },
      },
    },
    include: { poll: { include: { options: true } } },
  });

  if (post2.poll) {
    await prisma.pollVote.createMany({
      data: [
        {
          pollId: post2.poll.id,
          optionId: post2.poll.options[1].id,
          userId: amara.id,
        },
        {
          pollId: post2.poll.id,
          optionId: post2.poll.options[1].id,
          userId: zuri.id,
        },
        {
          pollId: post2.poll.id,
          optionId: post2.poll.options[2].id,
          userId: liam.id,
        },
      ],
      skipDuplicates: true,
    });
  }

  const post3 = await prisma.post.create({
    data: {
      authorId: zuri.id,
      content:
        "Clean workspace setup for testing local Ollama + multimodal PDF extraction.",
      image:
        "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=1000&auto=format&fit=crop",
      mediaAspect: "16:9",
      tags: ["setup", "ai", "coding"],
      visibility: "PUBLIC",
    },
  });

  const post4 = await prisma.post.create({
    data: {
      authorId: amara.id,
      content: "Testing native video playback inside the feed composer!",
      videoUrl:
        "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
      tags: ["video", "media"],
      visibility: "PUBLIC",
    },
  });

  const c1 = await prisma.comment.create({
    data: {
      postId: post1.id,
      authorId: liam.id,
      content:
        "The Neutral theme contrast + curved reply lines look super clean!",
    },
  });
  const r1 = await prisma.comment.create({
    data: {
      postId: post1.id,
      authorId: amara.id,
      parentId: c1.id,
      content:
        "@liamdesign Thanks! Wait until you test the canvas aspect-ratio cropper in the photo tab.",
    },
  });
  await prisma.comment.create({
    data: {
      postId: post1.id,
      authorId: zuri.id,
      parentId: r1.id,
      content:
        "@amaradev Just tried 4:5 crop + 1.5x zoom, works smoothly.",
    },
  });
  await prisma.comment.create({
    data: {
      postId: post1.id,
      authorId: zuri.id,
      content: "Also love the 24h username cooldown in Settings.",
    },
  });

  await prisma.commentLike.createMany({
    data: [
      { commentId: c1.id, userId: amara.id },
      { commentId: c1.id, userId: zuri.id },
      { commentId: r1.id, userId: liam.id },
    ],
    skipDuplicates: true,
  });

  await prisma.like.createMany({
    data: [
      { postId: post1.id, userId: liam.id },
      { postId: post1.id, userId: zuri.id },
      { postId: post3.id, userId: amara.id },
      { postId: post4.id, userId: liam.id },
    ],
    skipDuplicates: true,
  });

  await prisma.message.createMany({
    data: [
      {
        senderId: amara.id,
        receiverId: primaryUser.id,
        text: "Hey! Welcome to the redesigned Socially app. Try the new 24h statuses and polls!",
        status: "DELIVERED",
      },
      {
        senderId: liam.id,
        receiverId: primaryUser.id,
        text: "Check out the Settings page — you can set your profile rules and preview post history.",
        status: "SENT",
      },
      {
        senderId: zuri.id,
        receiverId: amara.id,
        text: "Are we testing Pusher presence channels next?",
        status: "READ",
      },
    ],
  });

  const group = await prisma.groupChat.create({
    data: {
      name: "Socially Builders",
      description: "Core engineering & design channel",
      creatorId: amara.id,
      members: {
        create: [
          { userId: amara.id },
          { userId: liam.id },
          { userId: zuri.id },
          ...(primaryUser.id !== amara.id ? [{ userId: primaryUser.id }] : []),
        ],
      },
    },
  });

  await prisma.message.createMany({
    data: [
      {
        senderId: amara.id,
        groupId: group.id,
        text: "Welcome to Socially Builders! Drop feedback on the new UI here.",
        status: "DELIVERED",
      },
      {
        senderId: liam.id,
        groupId: group.id,
        text: "Astryx Neutral + SideNav looks crisp in both light and dark modes.",
        status: "DELIVERED",
      },
    ],
  });

  const counts = {
    users: await prisma.user.count(),
    posts: await prisma.post.count(),
    polls: await prisma.poll.count(),
    comments: await prisma.comment.count(),
    stories: await prisma.story.count(),
    messages: await prisma.message.count(),
    groups: await prisma.groupChat.count(),
  };
  console.log("Seed complete! DB totals:", JSON.stringify(counts, null, 2));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
