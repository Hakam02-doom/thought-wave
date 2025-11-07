import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Users
  const user1 = await prisma.user.upsert({
    where: { username: 'sarah' },
    update: {},
    create: {
      name: 'Sarah Johnson',
      username: 'sarah',
      avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400&auto=format&fit=crop&q=60',
      bio: 'Vintage enthusiast | Memory collector | Nostalgia lover',
      location: 'Central Park,NYC'
    }
  });

  const emma = await prisma.user.upsert({
    where: { username: 'emma' },
    update: {},
    create: {
      name: 'Emma Thompson',
      username: 'emma',
      avatarUrl: 'https://i.pravatar.cc/150?img=47',
      bio: 'Photographer'
    }
  });

  await prisma.post.createMany({
    data: [
      {
        authorId: emma.id,
        text:
          "Found this beautiful vintage camera at the flea market today! It reminds me of my grandfather's old Leica. Sometimes the best memories come from unexpected discoveries.",
        imageUrl: null,
        likes: 24
      },
      {
        authorId: user1.id,
        text:
          'Went for a run this morning after weeks of procrastination. The first step was hard, but the sunrise made it worth it. Progress begins quietly — one step, one breath at a time.',
        imageUrl: null,
        likes: 89
      }
    ]
  });

  await prisma.group.createMany({
    data: [
      {
        name: 'The Retro Rewind',
        category: 'Technology',
        members: 1234,
        desc: 'A space for lovers of retro fashion, 80s/90s tech, cassette tapes, and all things throwback.',
        imageUrl: 'https://images.unsplash.com/photo-1520974735194-7b1f2a07e569?q=80&w=1200&auto=format&fit=crop'
      },
      {
        name: 'The Forgotten Places',
        category: 'Places',
        members: 1345,
        desc: 'Abandoned spaces. Untold stories. Photographers and explorers sharing hauntingly beautiful shots of forgotten.',
        imageUrl: 'https://images.unsplash.com/photo-1558985212-90f5bc09f3a7?q=80&w=1200&auto=format&fit=crop'
      }
    ]
  });

  await prisma.activity.createMany({
    data: [
      { type: 'like', text: 'Emma Thompson liked your post “Vintage Camera Collections”' },
      { type: 'comment', text: 'Emma Thompson commented on “Vintage Camera Collections”' },
      { type: 'badge', text: 'You earned the “Memory keeper” badge' }
    ]
  });

  await prisma.achievement.createMany({
    data: [
      { name: 'Camera', icon: 'fa-camera' },
      { name: 'Palette', icon: 'fa-palette' },
      { name: 'Brain', icon: 'fa-brain' },
      { name: 'Gamepad', icon: 'fa-gamepad' },
      { name: 'Compass', icon: 'fa-compass' }
    ]
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });


