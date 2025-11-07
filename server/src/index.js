import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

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
    include: { author: true }
  });
  res.json(posts);
});

app.post('/api/posts', async (req, res) => {
  const { authorId, text, imageUrl } = req.body;
  const post = await prisma.post.create({
    data: { authorId, text, imageUrl }
  });
  res.status(201).json(post);
});

app.post('/api/posts/:id/like', async (req, res) => {
  const id = Number(req.params.id);
  const post = await prisma.post.update({
    where: { id },
    data: { likes: { increment: 1 } }
  });
  res.json(post);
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

// Activities
app.get('/api/activities', async (req, res) => {
  const items = await prisma.activity.findMany({ orderBy: { createdAt: 'desc' } });
  res.json(items);
});

// Profile summary (static user: 1)
app.get('/api/profile', async (req, res) => {
  const user = await prisma.user.findFirst({ where: { id: 1 } });
  const counts = {
    posts: await prisma.post.count({ where: { authorId: 1 } }),
    followers: 892,
    following: 421
  };
  const achievements = await prisma.achievement.findMany();
  const gallery = await prisma.post.findMany({
    where: { authorId: 1 },
    take: 6,
    orderBy: { createdAt: 'desc' }
  });
  res.json({ user, counts, achievements, gallery });
});

// HTTP & Socket.io
const server = http.createServer(app);
const io = new SocketIOServer(server, { cors: { origin: '*' } });

io.on('connection', () => {
  // no-op; clients receive broadcasts below
});

let VISITORS_COUNT = 900;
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

server.listen(PORT, () => {
  /* eslint-disable no-console */
  console.log(`Server listening on http://localhost:${PORT}`);
});


