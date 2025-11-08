# Thought - Social Media Application

A modern social media application built with React, featuring a clean and minimalist design with purple accents.

## Features

- **Home Page**: View and interact with posts, share memories, and see trending topics
- **Discover Page**: Find new connections, search for friends, and explore user profiles
- **Responsive Design**: Works seamlessly on desktop and mobile devices
- **Modern UI**: Clean, minimalist design with smooth interactions

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm start
```

3. Open [http://localhost:3000](http://localhost:3000) in your browser

## Project Structure

```
src/
├── components/       # Reusable components (Header, Sidebars)
├── pages/           # Page components (Home, Discover)
├── App.js           # Main app component with routing
├── App.css          # App-level styles
└── index.js         # Entry point
```

## Available Scripts

- `npm start` - Runs the app in development mode
- `npm build` - Builds the app for production
- `npm test` - Launches the test runner

## Technologies Used

- React 18
- React Router DOM
- Font Awesome Icons
- CSS3

## Mock Reels API

This repo includes a complete mock "Instagram Reels" API for rapid UI development (no external services required).

Base URL: `http://localhost:4000`

Endpoints:
- `GET /api/reels?page=&limit=&q=` – paginated feed (supports `#tag` search)
- `GET /api/reels/:id` – single reel
- `POST /api/reels` – create a reel `{ userId, videoUrl, thumbnailUrl, caption }`
- `PATCH /api/reels/:id` – update caption
- `DELETE /api/reels/:id` – delete a reel
- `POST /api/reels/:id/like` – toggle like (use `x-session-id` header for per-session state)
- `POST /api/reels/:id/save` – toggle save (use `x-session-id`)
- `GET /api/reels/:id/comments` – list comments
- `POST /api/reels/:id/comments` – add comment `{ text, userId }`
- `GET /api/reels/trending` – trending by engagement
- `GET /api/users/:userId/reels` – reels by user
- `GET /api/search/hashtag/:tag` – hashtag search
- `GET /api/users/:id` – user profile (mock)

Reel JSON shape:
```
{
  "id": number,
  "user": { "id": number, "username": "string", "avatar": "url", "verified": boolean },
  "videoUrl": "url",
  "thumbnailUrl": "url",
  "caption": "string",
  "likes": number,
  "comments": number,
  "shares": number,
  "views": number,
  "duration": number,
  "timestamp": "ISOString",
  "soundName": "string",
  "soundArtist": "string",
  "isLiked": boolean,
  "isSaved": boolean
}
```

### Try the demo UI

Run the app and visit the `/reels-demo` route to see a mobile-friendly Reels feed with like/save, pagination, and a dark theme.

