import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import { OAuth2Client } from 'google-auth-library';
import path from 'path';

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 4000;
const FRONTEND_URL = process.env.FRONTEND_URL || '';

app.use(cors(FRONTEND_URL ? { origin: FRONTEND_URL, credentials: true } : {}));
app.use(express.json());
app.use('/uploads', express.static(path.resolve('uploads')));

const upload = multer({ dest: path.resolve('uploads') });

function sign(user) {
  return jwt.sign({ id: user.id, username: user.username }, process.env.JWT_SECRET || 'dev_secret', { expiresIn: '7d' });
}

const googleClientId = process.env.GOOGLE_CLIENT_ID || '158840173207-upfgkejjaphjevkobfohavgghqsieocr.apps.googleusercontent.com';
const googleClient = googleClientId ? new OAuth2Client(googleClientId) : null;

async function auth(req, res, next) {
  const hdr = req.headers.authorization || '';
  const token = hdr.startsWith('Bearer ') ? hdr.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret');
    req.userId = payload.id;
    next();
  } catch {
    res.status(401).json({ error: 'Unauthorized' });
  }
}

function getOptionalUserId(req) {
  try {
    const hdr = req.headers.authorization || '';
    const token = hdr.startsWith('Bearer ') ? hdr.slice(7) : null;
    if (!token) return null;
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret');
    if (payload && payload.id) return Number(payload.id);
  } catch {
    // ignore
  }
  return null;
}
// Auth
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { name, username, email, password } = req.body || {};
    if (!name || !username || !password) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    const existing = await prisma.user.findFirst({
      where: { OR: [{ username }, ...(email ? [{ email }] : [])] }
    });
    if (existing) {
      return res.status(409).json({ error: 'Username or email already in use' });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        name,
        username,
        email: (email && String(email).trim()) ? String(email).trim() : null,
        passwordHash
      }
    });
    return res.json({ token: sign(user), user });
  } catch (err) {
    return res.status(500).json({ error: 'Signup failed' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  const user = await prisma.user.findFirst({ where: { username } });
  if (!user || !user.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  res.json({ token: sign(user), user });
});

// Google Sign-in using ID token (Google Identity Services)
app.post('/api/auth/google', async (req, res) => {
  try {
    // Dev fallback if GOOGLE_CLIENT_ID is not configured
    if (!googleClient) {
      if (process.env.NODE_ENV !== 'production') {
        const devKey = String((req.body && req.body.credential) || 'dev').slice(0, 20);
        const baseUsername = `google_${devKey}`.replace(/[^a-zA-Z0-9_]/g, '_');
        let candidate = baseUsername;
        let suffix = 1;
        // ensure unique username
        // eslint-disable-next-line no-constant-condition
        while (await prisma.user.findFirst({ where: { username: candidate } })) {
          candidate = `${baseUsername}_${suffix++}`;
        }
        const user = await prisma.user.create({
          data: {
            name: 'Google User',
            username: candidate,
            email: null,
            passwordHash: null,
            avatarUrl: null
          }
        });
        return res.json({ token: sign(user), user });
      }
      return res.status(400).json({ error: 'Google login not configured' });
    }
    const { credential } = req.body || {};
    if (!credential) return res.status(400).json({ error: 'Missing credential' });
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: googleClientId
    });
    const payload = ticket.getPayload();
    if (!payload) return res.status(401).json({ error: 'Invalid Google token' });
    const email = payload.email || null;
    const name = payload.name || 'Google User';
    const picture = payload.picture || null;
    const sub = payload.sub || '';

    // Try to find user by email first; if no email, fall back to synthetic username
    let user = null;
    if (email) {
      user = await prisma.user.findFirst({ where: { email } });
    }
    if (!user) {
      const baseUsername = (email ? String(email).split('@')[0] : `google_${sub.slice(0, 8)}`).replace(/[^a-zA-Z0-9_]/g, '_');
      // ensure unique username
      let candidate = baseUsername;
      let suffix = 1;
      // eslint-disable-next-line no-constant-condition
      while (await prisma.user.findFirst({ where: { username: candidate } })) {
        candidate = `${baseUsername}_${suffix++}`;
      }
      user = await prisma.user.create({
        data: {
          name,
          username: candidate,
          email,
          passwordHash: null,
          avatarUrl: picture
        }
      });
    }
    return res.json({ token: sign(user), user });
  } catch (e) {
    // In development, fall back to a local flow so the app remains usable
    if (process.env.NODE_ENV !== 'production') {
      try {
        const devKey = String((req.body && req.body.credential) || 'dev').slice(0, 20);
        const baseUsername = `google_${devKey}`.replace(/[^a-zA-Z0-9_]/g, '_');
        let candidate = baseUsername;
        let suffix = 1;
        // eslint-disable-next-line no-constant-condition
        while (await prisma.user.findFirst({ where: { username: candidate } })) {
          candidate = `${baseUsername}_${suffix++}`;
        }
        const user = await prisma.user.create({
          data: {
            name: 'Google User',
            username: candidate,
            email: null,
            passwordHash: null,
            avatarUrl: null
          }
        });
        return res.json({ token: sign(user), user });
      } catch {
        // ignore and fall through to error
      }
    }
    return res.status(401).json({ error: 'Google authentication failed' });
  }
});

// Upload
app.post('/api/upload', auth, upload.single('file'), (req, res) => {
  const url = `/uploads/${req.file.filename}`;
  res.json({ url });
});

app.get('/api/health', (req, res) => res.json({ ok: true }));

// Highlights endpoint
app.get('/api/highlights', async (_req, res) => {
  const payload = {
    memoriesShared: await prisma.post.count(),
    friendsConnected: await prisma.user.count(),
    visitorsCounts: VISITORS_COUNT,
    groupsJoined: await prisma.group.count()
  };
  res.json(payload);
});

// Posts
app.get('/api/posts', async (req, res) => {
  const posts = await prisma.post.findMany({
    orderBy: { createdAt: 'desc' },
    include: { author: true, images: true, _count: { select: { comments: true } } }
  });
  const userId = getOptionalUserId(req);
  if (!userId) return res.json(posts);
  const postIds = posts.map((p) => p.id);
  const likes = await prisma.postLike.findMany({
    where: { userId, postId: { in: postIds } },
    select: { postId: true }
  });
  const likedSet = new Set(likes.map((l) => l.postId));
  const enriched = posts.map((p) => ({ ...p, likedByMe: likedSet.has(p.id) }));
  res.json(enriched);
});

app.post('/api/posts', auth, async (req, res) => {
  const { text, imageUrl, imageUrls } = req.body || {};
  const imagesToCreate = Array.isArray(imageUrls) ? imageUrls : (imageUrl ? [imageUrl] : []);
  const created = await prisma.post.create({
    data: {
      authorId: Number(req.userId),
      text: text || '',
      imageUrl: null,
      images: imagesToCreate.length ? { create: imagesToCreate.map((u) => ({ url: u })) } : undefined
    }
  });
  const post = await prisma.post.findFirst({ where: { id: created.id }, include: { author: true, images: true } });
  emitHighlights();
  io.emit('post:new', post);
  res.status(201).json(post);
});

app.post('/api/posts/:id/like', auth, async (req, res) => {
  const id = Number(req.params.id);
  const userId = Number(req.userId);
  // Ensure user can only like once
  const existing = await prisma.postLike.findUnique({
    where: { postId_userId: { postId: id, userId } }
  }).catch(() => null);
  if (existing) {
    const post = await prisma.post.findUnique({
      where: { id },
      include: { author: true, images: true }
    });
    return res.json({ ...post, likedByMe: true });
  }
  await prisma.postLike.create({ data: { postId: id, userId } });
  const post = await prisma.post.update({
    where: { id },
    data: { likes: { increment: 1 } },
    include: { author: true, images: true }
  });
  io.emit('post:like', { id, likes: post.likes });
  res.json({ ...post, likedByMe: true });
});

// Comments
app.get('/api/posts/:id/comments', async (req, res) => {
  const postId = Number(req.params.id);
  const comments = await prisma.comment.findMany({
    where: { postId },
    include: { author: true },
    orderBy: { createdAt: 'asc' }
  });
  res.json(comments);
});

app.post('/api/posts/:id/comments', async (req, res) => {
  const postId = Number(req.params.id);
  const { authorId, text } = req.body;
  const comment = await prisma.comment.create({ data: { postId, authorId, text } });
  // Re-fetch with author relation for accurate username/avatar in clients
  const full = await prisma.comment.findUnique({
    where: { id: comment.id },
    include: { author: true }
  });
  await prisma.activity.create({ data: { type: 'comment', text: `User ${authorId} commented` } });
  io.emit('comment:new', { postId, comment: full });
  res.status(201).json(full);
});

// Users (Discover)
app.get('/api/users', async (req, res) => {
  const users = await prisma.user.findMany({ orderBy: { id: 'asc' } });
  res.json(users);
});

// Groups
app.get('/api/groups', async (req, res) => {
  const groups = await prisma.group.findMany({ orderBy: { id: 'asc' } });
  res.json(groups);
});

app.post('/api/groups/:id/join', async (req, res) => {
  const groupId = Number(req.params.id);
  const { userId } = req.body;
  const existing = await prisma.groupMember.findFirst({ where: { groupId, userId } });
  if (existing) {
    await prisma.groupMember.delete({ where: { id: existing.id } });
    return res.json({ joined: false });
  }
  await prisma.groupMember.create({ data: { groupId, userId } });
  res.json({ joined: true });
});

// Activities (enriched with basic user info when inferable)
app.get('/api/activities', async (req, res) => {
  const items = await prisma.activity.findMany({ orderBy: { createdAt: 'desc' } });
  if (!items?.length) return res.json(items);

  // Try to infer related userIds from legacy text messages to avoid a schema change.
  const userIds = new Set();
  const inferredUserIdByActivityId = new Map();
  for (const a of items) {
    // comment: "User {id} commented"
    if (a.type === 'comment') {
      const m = a.text?.match(/User\s+(\d+)\s+commented/i);
      if (m) {
        const uid = Number(m[1]);
        if (uid) {
          userIds.add(uid);
          inferredUserIdByActivityId.set(a.id, uid);
        }
      }
    }
    // follow: "You followed user {id}"
    if (a.type === 'follow') {
      const m = a.text?.match(/You\s+followed\s+user\s+(\d+)/i);
      if (m) {
        const uid = Number(m[1]);
        if (uid) {
          userIds.add(uid);
          inferredUserIdByActivityId.set(a.id, uid);
        }
      }
    }
  }

  let usersById = {};
  if (userIds.size > 0) {
    const users = await prisma.user.findMany({
      where: { id: { in: Array.from(userIds) } },
      select: { id: true, name: true, avatarUrl: true }
    });
    usersById = users.reduce((acc, u) => {
      acc[u.id] = u;
      return acc;
    }, {});
  }

  const enriched = items.map((a) => {
    const uid = inferredUserIdByActivityId.get(a.id);
    const u = uid ? usersById[uid] : null;
    return {
      ...a,
      user: u
        ? { id: u.id, name: u.name, avatar: u.avatarUrl || null }
        : null,
    };
  });
  res.json(enriched);
});

// Follow toggle (simplified without Follow table)
app.post('/api/follow/toggle', auth, async (req, res) => {
  const followerId = Number(req.userId);
  const { userId } = req.body || {};
  const followingId = Number(userId);
  if (!followingId || followingId === followerId) return res.status(400).json({ error: 'Invalid target' });
  const existing = await prisma.follow.findFirst({ where: { followerId, followingId } }).catch(() => null);
  if (existing) {
    await prisma.follow.delete({ where: { id: existing.id } });
    return res.json({ following: false });
  }
  await prisma.follow.create({ data: { followerId, followingId } });
  await prisma.activity.create({ data: { type: 'follow', text: `You followed user ${followingId}` } });
  io.emit('notification:new', { type: 'follow', userId: followingId });
  res.json({ following: true });
});

// Profile summary for current user
app.get('/api/profile', auth, async (req, res) => {
  const uid = Number(req.userId);
  const user = await prisma.user.findFirst({ where: { id: uid } });
  const counts = {
    posts: await prisma.post.count({ where: { authorId: uid } }),
    followers: await prisma.follow.count({ where: { followingId: uid } }).catch(() => 892),
    following: await prisma.follow.count({ where: { followerId: uid } }).catch(() => 421),
  };
  const achievements = await prisma.achievement.findMany();
  const posts = await prisma.post.findMany({
    where: { authorId: uid },
    take: 6,
    orderBy: { createdAt: 'desc' },
    include: { images: true }
  });
  const gallery = posts.map((p) => ({ id: p.id, imageUrl: p.images[0]?.url || null }));
  res.json({ user, counts, achievements, gallery });
});

// Public profile by username
app.get('/api/users/:username/profile', async (req, res) => {
  const username = String(req.params.username);
  const user = await prisma.user.findFirst({ where: { username } });
  if (!user) return res.status(404).json({ error: 'User not found' });
  const uid = user.id;
  const counts = {
    posts: await prisma.post.count({ where: { authorId: uid } }),
    followers: await prisma.follow.count({ where: { followingId: uid } }).catch(() => 0),
    following: await prisma.follow.count({ where: { followerId: uid } }).catch(() => 0),
  };
  const achievements = await prisma.achievement.findMany();
  const posts = await prisma.post.findMany({
    where: { authorId: uid },
    take: 12,
    orderBy: { createdAt: 'desc' },
    include: { images: true }
  });
  const gallery = posts.map((p) => ({ id: p.id, imageUrl: p.images[0]?.url || null }));
  // optional viewer follow state
  let isFollowing = false;
  try {
    const hdr = req.headers.authorization || '';
    const token = hdr.startsWith('Bearer ') ? hdr.slice(7) : null;
    if (token) {
      const payload = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret');
      const viewerId = Number(payload.id);
      if (viewerId) {
        const rel = await prisma.follow.findFirst({ where: { followerId: viewerId, followingId: uid } });
        isFollowing = Boolean(rel);
      }
    }
  } catch {
    // ignore
  }
  res.json({ user, counts, achievements, gallery, isFollowing });
});

// Update current user's profile (avatar/bio/location/name)
app.patch('/api/profile', auth, async (req, res) => {
  const uid = Number(req.userId);
  const { avatarUrl, bio, location, name } = req.body || {};
  const updated = await prisma.user.update({
    where: { id: uid },
    data: {
      ...(avatarUrl !== undefined ? { avatarUrl } : {}),
      ...(bio !== undefined ? { bio } : {}),
      ...(location !== undefined ? { location } : {}),
      ...(name !== undefined ? { name } : {}),
    }
  });
  res.json({ user: updated });
});

// ----- Chat helpers (in-memory presence) -----
const onlineUsers = new Map(); // userId -> socketId

async function isParticipant(userId, chatId) {
  const rel = await prisma.chatParticipant.findFirst({ where: { userId: Number(userId), chatId: Number(chatId) } });
  return Boolean(rel);
}

async function getUserChatIds(userId) {
  const rows = await prisma.chatParticipant.findMany({ where: { userId: Number(userId) } });
  return rows.map((r) => r.chatId);
}

// ----- Chat REST API -----

// Ensure individual chat exists between current user and target user
app.post('/api/chats/ensure', auth, async (req, res) => {
  const me = Number(req.userId);
  const { userId } = req.body || {};
  const other = Number(userId);
  if (!other || other === me) return res.status(400).json({ error: 'Invalid user' });
  // Try to find existing chat with exactly these two participants and type individual
  const candidates = await prisma.chat.findMany({
    where: {
      type: 'individual',
      participants: { some: { userId: me } }
    },
    include: { participants: true }
  });
  const existing = candidates.find((c) => c.participants.length === 2 && c.participants.some((p) => p.userId === other));
  if (existing) return res.json(existing);
  const chat = await prisma.chat.create({
    data: {
      type: 'individual',
      participants: {
        create: [{ userId: me }, { userId: other }]
      }
    },
    include: { participants: true }
  });
  res.status(201).json(chat);
});

// Create group chat
app.post('/api/groups/create', auth, async (req, res) => {
  const me = Number(req.userId);
  const { title, userIds = [] } = req.body || {};
  const uniqueIds = Array.from(new Set([me, ...userIds.map(Number)].filter(Boolean)));
  if (uniqueIds.length < 2) return res.status(400).json({ error: 'At least 2 members required' });
  const chat = await prisma.chat.create({
    data: {
      type: 'group',
      title: title || 'New group',
      participants: { create: uniqueIds.map((u) => ({ userId: u, role: u === me ? 'admin' : 'member' })) }
    },
    include: { participants: true }
  });
  res.status(201).json(chat);
});

// List chats for current user with last message and unread count
app.get('/api/chats', auth, async (req, res) => {
  const me = Number(req.userId);
  const parts = await prisma.chatParticipant.findMany({
    where: { userId: me },
    include: {
      chat: {
        include: {
          participants: { include: { user: true } },
          messages: { orderBy: { createdAt: 'desc' }, take: 1 }
        }
      }
    },
    orderBy: { id: 'desc' }
  });
  const chats = await Promise.all(parts.map(async (p) => {
    const unread = await prisma.messageStatus.count({
      where: { userId: me, status: { not: 'read' }, message: { chatId: p.chatId } }
    });
    return {
      id: p.chat.id,
      type: p.chat.type,
      title: p.chat.title,
      avatarUrl: p.chat.avatarUrl,
      participants: p.chat.participants.map((x) => ({ id: x.user.id, username: x.user.username, name: x.user.name, avatarUrl: x.user.avatarUrl })),
      lastMessage: p.chat.messages[0] || null,
      unreadCount: unread
    };
  }));
  res.json(chats);
});

// Paginate messages in a chat
app.get('/api/chats/:chatId/messages', auth, async (req, res) => {
  const me = Number(req.userId);
  const chatId = Number(req.params.chatId);
  if (!(await isParticipant(me, chatId))) return res.status(403).json({ error: 'Forbidden' });
  const before = req.query.before ? new Date(String(req.query.before)) : null;
  const take = Math.min(50, Math.max(1, Number(req.query.limit) || 30));
  const where = { chatId };
  const messages = await prisma.message.findMany({
    where: before ? { ...where, createdAt: { lt: before } } : where,
    orderBy: { createdAt: 'desc' },
    take
  });
  res.json(messages.reverse());
});

// Send message (text/media)
app.post('/api/messages/send', auth, async (req, res) => {
  const me = Number(req.userId);
  const { chatId, toUserId, type = 'text', content = '', mediaUrl = null, replyToId = null } = req.body || {};
  let cid = Number(chatId || 0);
  if (!cid && toUserId) {
    // ensure 1:1 chat
    const ensure = await prisma.chat.create({
      data: {
        type: 'individual',
        participants: { create: [{ userId: me }, { userId: Number(toUserId) }] }
      }
    });
    cid = ensure.id;
  }
  if (!(await isParticipant(me, cid))) return res.status(403).json({ error: 'Forbidden' });
  const msg = await prisma.message.create({
    data: {
      chatId: cid,
      senderId: me,
      type,
      content,
      mediaUrl,
      replyToId: replyToId ? Number(replyToId) : null,
      status: 'sent'
    }
  });
  // Create receipts for other participants
  const participants = await prisma.chatParticipant.findMany({ where: { chatId: cid } });
  await Promise.all(participants
    .filter((p) => p.userId !== me)
    .map((p) => prisma.messageStatus.create({ data: { messageId: msg.id, userId: p.userId, status: 'sent' } })));
  io.to(`chat_${cid}`).emit('message:new', { chatId: cid, message: msg });
  res.status(201).json(msg);
});

// Mark message as read by current user
app.post('/api/messages/:messageId/read', auth, async (req, res) => {
  const me = Number(req.userId);
  const messageId = Number(req.params.messageId);
  const message = await prisma.message.findFirst({ where: { id: messageId } });
  if (!message) return res.status(404).json({ error: 'Not found' });
  if (!(await isParticipant(me, message.chatId))) return res.status(403).json({ error: 'Forbidden' });
  await prisma.messageStatus.upsert({
    where: { messageId_userId: { messageId, userId: me } },
    update: { status: 'read', timestamp: new Date() },
    create: { messageId, userId: me, status: 'read' }
  });
  io.to(`chat_${message.chatId}`).emit('message:read', { chatId: message.chatId, messageId, userId: me });
  res.json({ ok: true });
});

// Calls
app.post('/api/calls/initiate', auth, async (req, res) => {
  const me = Number(req.userId);
  const { chatId, type = 'voice' } = req.body || {};
  if (!(await isParticipant(me, Number(chatId)))) return res.status(403).json({ error: 'Forbidden' });
  const call = await prisma.call.create({
    data: { type, chatId: Number(chatId), initiatorId: me, status: 'ongoing' }
  });
  io.to(`chat_${chatId}`).emit('call:initiate', { callId: call.id, chatId, type, initiatorId: me });
  res.status(201).json(call);
});

app.post('/api/calls/end', auth, async (req, res) => {
  const me = Number(req.userId);
  const { callId } = req.body || {};
  const call = await prisma.call.findFirst({ where: { id: Number(callId) } });
  if (!call) return res.status(404).json({ error: 'Not found' });
  if (!(await isParticipant(me, Number(call.chatId)))) return res.status(403).json({ error: 'Forbidden' });
  const updated = await prisma.call.update({ where: { id: call.id }, data: { status: 'completed', endTime: new Date() } });
  io.to(`chat_${call.chatId}`).emit('call:end', { callId: call.id });
  res.json(updated);
});

app.get('/api/calls/history', auth, async (req, res) => {
  const me = Number(req.userId);
  const chatIds = await getUserChatIds(me);
  const list = await prisma.call.findMany({
    where: { chatId: { in: chatIds } },
    orderBy: { startTime: 'desc' },
    take: 100
  });
  res.json(list);
});

// HTTP & Socket.io
const server = http.createServer(app);
const io = new SocketIOServer(server, { cors: { origin: FRONTEND_URL || '*' } });

// Socket auth
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.replace(/^Bearer /, '');
    if (!token) return next();
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret');
    socket.userId = Number(payload.id);
  } catch {
    // unauthenticated socket allowed for read-only reels etc.
  }
  next();
});

io.on('connection', (socket) => {
  const uid = Number(socket.userId || 0);
  if (uid) {
    onlineUsers.set(uid, socket.id);
    io.emit('user:online', { userId: uid });
  }

  socket.on('chat:join', async ({ chatId }) => {
    if (!uid) return;
    if (!(await isParticipant(uid, Number(chatId)))) return;
    socket.join(`chat_${chatId}`);
  });

  socket.on('typing:start', ({ chatId }) => {
    if (!uid) return;
    socket.to(`chat_${chatId}`).emit('typing:start', { chatId, userId: uid });
  });
  socket.on('typing:stop', ({ chatId }) => {
    if (!uid) return;
    socket.to(`chat_${chatId}`).emit('typing:stop', { chatId, userId: uid });
  });

  // WebRTC signaling passthrough
  socket.on('call:signal', ({ toUserId, data }) => {
    const target = onlineUsers.get(Number(toUserId));
    if (target) io.to(target).emit('call:signal', { fromUserId: uid, data });
  });

  socket.on('disconnect', () => {
    if (uid) {
      onlineUsers.delete(uid);
      io.emit('user:offline', { userId: uid, lastSeen: Date.now() });
    }
  });
});

let VISITORS_COUNT = 900;

// ---------- Mock Reels API (in-memory) ----------
// Extensive mock suitable for frontend development with 50+ reels
const REELS_USERS = [];
for (let i = 1; i <= 8; i++) {
  const username = [
    'alex_travels',
    'foodie_mike',
    'dance_queen',
    'code_master',
    'nature_nerd',
    'city_runner',
    'photo_geek',
    'music_maven'
  ][i - 1] || `user_${i}`;
  REELS_USERS.push({
    id: i,
    username,
    avatar: `https://i.pravatar.cc/150?img=${i + 10}`,
    verified: Math.random() > 0.7
  });
}

const SAMPLE_VIDEOS = [
  'https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
  'https://storage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
  'https://storage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
  'https://cdn.coverr.co/videos/coverr-beach-waves-1499/1080p.mp4',
  'https://cdn.coverr.co/videos/coverr-streets-of-manhattan-2055/1080p.mp4',
  'https://cdn.coverr.co/videos/coverr-riding-through-the-forest-7486/1080p.mp4',
  'https://cdn.coverr.co/videos/coverr-waterfall-1936/1080p.mp4'
];
const SAMPLE_HASHTAGS = ['travel','food','dance','coding','nature','city','design','minimalism','coffee','night','forest','ocean','relax','mountains','adventure'];

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
function pick(arr) { return arr[randomInt(0, arr.length - 1)]; }
function formatCaption() {
  const words = ['Amazing','Incredible','Check this out','New clip','POV','Behind the scenes','Daily','Quick tip','First try','Weekend vibes'];
  const tags = [pick(SAMPLE_HASHTAGS), pick(SAMPLE_HASHTAGS)];
  return `${pick(words)}! #${tags[0]} #${tags[1]}`;
}

const REELS = [];
for (let i = 1; i <= 60; i++) {
  const user = pick(REELS_USERS);
  const duration = randomInt(5, 30);
  const ts = Date.now() - randomInt(0, 7 * 24 * 3600 * 1000);
  const likes = randomInt(1000, 100000);
  const views = randomInt(10000, 1000000);
  const saves = randomInt(50, Math.floor(likes / 4));
  const comments = randomInt(10, 5000);
  const hashtags = [pick(SAMPLE_HASHTAGS), pick(SAMPLE_HASHTAGS)];
  REELS.push({
    id: i,
    user: { ...user },
    userId: user.id,
    videoUrl: pick(SAMPLE_VIDEOS),
    thumbnailUrl: `https://picsum.photos/seed/reel_${i}/600/900`,
    caption: formatCaption(),
    likes, comments, shares: randomInt(10, 5000), views, duration,
    createdAt: ts,
    timestamp: new Date(ts).toISOString(),
    soundName: pick(['Original Audio', 'Street Vibes', 'Ocean Waves', 'City Nights', 'Forest Walk']),
    soundArtist: pick(['Unknown', 'DJ Mock', 'Sample Artist', 'Coverr', 'GTV']),
    hashtags
  });
}
const REEL_COMMENTS = new Map();
for (let i = 1; i <= 60; i++) {
  const count = randomInt(0, 5);
  const list = [];
  for (let c = 1; c <= count; c++) {
    const u = pick(REELS_USERS);
    list.push({ id: c, userId: u.id, username: u.username, text: 'Awesome!', createdAt: Date.now() - randomInt(1, 5000000) });
  }
  REEL_COMMENTS.set(i, list);
}
// per-session like/save state maps
const REEL_LIKES = new Map(); // key: sid -> Set<reelId>
const REEL_SAVES = new Map(); // key: sid -> Set<reelId>

function getLikeSet(sid) {
  const key = String(sid || 'anon');
  if (!REEL_LIKES.has(key)) REEL_LIKES.set(key, new Set());
  return REEL_LIKES.get(key);
}
function getSaveSet(sid) {
  const key = String(sid || 'anon');
  if (!REEL_SAVES.has(key)) REEL_SAVES.set(key, new Set());
  return REEL_SAVES.get(key);
}

// GET /api/reels?page=&limit=&q=
app.get('/api/reels', async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 10));
  const q = String(req.query.q || '').trim().replace(/^#/, '').toLowerCase();
  const sid = req.headers['x-session-id'] || req.query.sid || 'anon';

  let source = REELS.slice().sort((a, b) => b.createdAt - a.createdAt);
  if (q) {
    source = source.filter((r) =>
      r.caption.toLowerCase().includes(q) || (r.hashtags || []).some((h) => h.toLowerCase().includes(q))
    );
  }
  // Simulate views increasing
  source.forEach((r) => {
    r.views += Math.floor(Math.random() * 5);
  });
  const start = (page - 1) * limit;
  const end = start + limit;
  const liked = getLikeSet(sid);
  const saved = getSaveSet(sid);
  const items = source.slice(start, end).map((r) => ({
    id: r.id,
    user: r.user,
    videoUrl: r.videoUrl,
    thumbnailUrl: r.thumbnailUrl,
    caption: r.caption,
    likes: r.likes,
    comments: (REEL_COMMENTS.get(r.id) || []).length,
    shares: r.shares,
    views: r.views,
    duration: r.duration,
    timestamp: r.timestamp,
    soundName: r.soundName,
    soundArtist: r.soundArtist,
    isLiked: liked.has(r.id),
    isSaved: saved.has(r.id),
  }));
  res.json({ page, limit, total: source.length, items });
});

// Single reel
app.get('/api/reels/:id', (req, res) => {
  const id = Number(req.params.id);
  const sid = req.headers['x-session-id'] || req.query.sid || 'anon';
  const r = REELS.find((x) => x.id === id);
  if (!r) return res.status(404).json({ error: 'Not found' });
  res.json({
    id: r.id, user: r.user, videoUrl: r.videoUrl, thumbnailUrl: r.thumbnailUrl, caption: r.caption,
    likes: r.likes, comments: (REEL_COMMENTS.get(r.id) || []).length, shares: r.shares, views: r.views,
    duration: r.duration, timestamp: r.timestamp, soundName: r.soundName, soundArtist: r.soundArtist,
    isLiked: getLikeSet(sid).has(r.id), isSaved: getSaveSet(sid).has(r.id)
  });
});

// Create reel
app.post('/api/reels', (req, res) => {
  const { userId = 1, videoUrl, thumbnailUrl, caption = '' } = req.body || {};
  if (!videoUrl) return res.status(400).json({ error: 'videoUrl required' });
  const uid = Number(userId) || 1;
  const user = REELS_USERS.find((u) => u.id === uid) || REELS_USERS[0];
  const id = (REELS.at(-1)?.id || 0) + 1;
  const now = Date.now();
  const reel = {
    id,
    user: { ...user },
    userId: user.id,
    videoUrl,
    thumbnailUrl: thumbnailUrl || `https://picsum.photos/seed/reel_${id}/600/900`,
    caption,
    likes: 0,
    comments: 0,
    shares: 0,
    views: 0,
    duration: randomInt(5, 30),
    createdAt: now,
    timestamp: new Date(now).toISOString(),
    soundName: 'Original Audio',
    soundArtist: user.username,
    hashtags: []
  };
  REELS.push(reel);
  res.status(201).json(reel);
});

// Update reel (caption only for mock)
app.patch('/api/reels/:id', (req, res) => {
  const id = Number(req.params.id);
  const reel = REELS.find((r) => r.id === id);
  if (!reel) return res.status(404).json({ error: 'Not found' });
  const { caption } = req.body || {};
  if (typeof caption === 'string') reel.caption = caption;
  res.json(reel);
});

// Delete reel
app.delete('/api/reels/:id', (req, res) => {
  const id = Number(req.params.id);
  const idx = REELS.findIndex((r) => r.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  REELS.splice(idx, 1);
  REEL_COMMENTS.delete(id);
  res.status(204).end();
});

// POST /api/reels/:id/like (toggle)
app.post('/api/reels/:id/like', (req, res) => {
  const id = Number(req.params.id);
  const reel = REELS.find((r) => r.id === id);
  if (!reel) return res.status(404).json({ error: 'Not found' });
  const sid = req.headers['x-session-id'] || req.query.sid || 'anon';
  const set = getLikeSet(sid);
  if (set.has(id)) {
    set.delete(id);
    reel.likes = Math.max(0, reel.likes - 1);
    return res.json({ liked: false, likes: reel.likes });
  }
  set.add(id);
  reel.likes += 1;
  res.json({ liked: true, likes: reel.likes });
});

// POST /api/reels/:id/save (toggle)
app.post('/api/reels/:id/save', (req, res) => {
  const id = Number(req.params.id);
  const reel = REELS.find((r) => r.id === id);
  if (!reel) return res.status(404).json({ error: 'Not found' });
  const sid = req.headers['x-session-id'] || req.query.sid || 'anon';
  const set = getSaveSet(sid);
  if (set.has(id)) {
    set.delete(id);
    reel.saves = Math.max(0, reel.saves - 1);
    return res.json({ saved: false, saves: reel.saves });
  }
  set.add(id);
  reel.saves += 1;
  res.json({ saved: true, saves: reel.saves });
});

// Comments
app.get('/api/reels/:id/comments', (req, res) => {
  const id = Number(req.params.id);
  const list = REEL_COMMENTS.get(id) || [];
  res.json(list);
});

app.post('/api/reels/:id/comments', (req, res) => {
  const id = Number(req.params.id);
  const reel = REELS.find((r) => r.id === id);
  if (!reel) return res.status(404).json({ error: 'Not found' });
  const text = String((req.body && req.body.text) || '').trim();
  const userId = Number(req.body?.userId || 0) || 1;
  const username = REELS_USERS.find((u) => u.id === userId)?.username || 'guest';
  if (!text) return res.status(400).json({ error: 'Text required' });
  const list = REEL_COMMENTS.get(id) || [];
  const comment = { id: (list.at(-1)?.id || 0) + 1, userId, username, text, createdAt: Date.now() };
  list.push(comment);
  REEL_COMMENTS.set(id, list);
  reel.comments = (REEL_COMMENTS.get(id) || []).length;
  res.status(201).json(comment);
});

// Trending by engagement
app.get('/api/reels/trending', (req, res) => {
  const ranked = REELS.slice().sort((a, b) => {
    const ea = a.likes * 2 + a.saves * 1.5 + a.comments * 2 + a.views * 0.2;
    const eb = b.likes * 2 + b.saves * 1.5 + b.comments * 2 + b.views * 0.2;
    return eb - ea;
  });
  res.json(ranked.slice(0, 10));
});

// Reels by user
app.get('/api/reels/users/:username', async (req, res) => {
  const username = String(req.params.username);
  const user = await prisma.user.findFirst({ where: { username } });
  if (!user) return res.status(404).json({ error: 'User not found' });
  const items = REELS.filter((r) => r.userId === Number(user.id)).sort((a, b) => b.createdAt - a.createdAt);
  res.json(items);
});

// Reels by userId (mock users list)
app.get('/api/users/:userId/reels', (req, res) => {
  const userId = Number(req.params.userId);
  const items = REELS.filter((r) => r.userId === userId).sort((a, b) => b.createdAt - a.createdAt);
  res.json(items);
});

// User profile (mock user)
app.get('/api/users/:id', (req, res) => {
  const id = Number(req.params.id);
  const u = REELS_USERS.find((x) => x.id === id);
  if (!u) return res.status(404).json({ error: 'User not found' });
  const reelsCount = REELS.filter((r) => r.userId === id).length;
  res.json({
    id: u.id, username: u.username, avatar: u.avatar, verified: u.verified,
    followers: randomInt(100, 50000), following: randomInt(10, 1000), reels: reelsCount
  });
});

// Hashtag search
app.get('/api/search/hashtag/:tag', (req, res) => {
  const tag = String(req.params.tag || '').toLowerCase();
  const items = REELS.filter((r) => (r.hashtags || []).some((h) => h.toLowerCase() === tag))
    .sort((a, b) => b.createdAt - a.createdAt);
  res.json(items);
});

async function emitHighlights() {
  try {
    VISITORS_COUNT += Math.floor(Math.random() * 5); // simulate traffic
    const payload = {
      memoriesShared: await prisma.post.count(),
      friendsConnected: await prisma.user.count(),
      visitorsCounts: VISITORS_COUNT,
      groupsJoined: await prisma.group.count()
    };
    io.emit('highlights:update', payload);
  } catch (e) {
    // ignore transient errors
  }
}
setInterval(emitHighlights, 5000);

const HOST = process.env.HOST || '0.0.0.0';
server.listen(PORT, HOST, () => {
  /* eslint-disable no-console */
  console.log(`Server listening on http://${HOST}:${PORT}`);
});

// ---- Serve frontend build in production ----
try {
  const CLIENT_BUILD = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../build');
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(CLIENT_BUILD));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api')) return res.status(404).end();
      res.sendFile(path.join(CLIENT_BUILD, 'index.html'));
    });
  }
} catch {
  // ignore if path resolution fails in dev
}

// ---------------- Stories API ----------------
// Create story (expects mediaUrl from previous /upload, or direct)
app.post('/api/stories', auth, async (req, res) => {
  const uid = Number(req.userId);
  const { mediaUrl, mediaType = 'image' } = req.body || {};
  if (!mediaUrl) return res.status(400).json({ error: 'mediaUrl required' });
  const story = await prisma.story.create({
    data: {
      userId: uid,
      mediaUrl,
      mediaType,
      expiresAt: new Date(Date.now() + 24 * 3600 * 1000),
    }
  });
  const enriched = await prisma.story.findUnique({ where: { id: story.id }, include: { user: true } });
  io.emit('story:new', enriched);
  res.status(201).json(enriched);
});

// All active stories grouped by user (latest first)
app.get('/api/stories', async (_req, res) => {
  const now = new Date();
  const stories = await prisma.story.findMany({
    where: { expiresAt: { gt: now } },
    orderBy: { createdAt: 'desc' },
    include: { user: true, views: true }
  });
  // Return as-is; client can group by user
  res.json(stories);
});

// Stories for specific user
app.get('/api/stories/user/:userId', async (req, res) => {
  const userId = Number(req.params.userId);
  const now = new Date();
  const items = await prisma.story.findMany({
    where: { userId, expiresAt: { gt: now } },
    orderBy: { createdAt: 'asc' },
    include: { user: true, views: true }
  });
  res.json(items);
});

// Mark a story as viewed
app.post('/api/stories/:id/view', auth, async (req, res) => {
  const sid = Number(req.params.id);
  const viewerId = Number(req.userId);
  // upsert unique(view)
  await prisma.storyView.upsert({
    where: { storyId_viewerId: { storyId: sid, viewerId } },
    update: { viewedAt: new Date() },
    create: { storyId: sid, viewerId }
  }).catch(() => {});
  io.emit('story:view', { storyId: sid, viewerId });
  res.json({ ok: true });
});

