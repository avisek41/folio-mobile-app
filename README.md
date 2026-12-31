# Folio — Expo client for the publishing API

Presentation-ready Expo (React Native + TypeScript) app for Folio, a stories and publishing platform. The NestJS API handles authentication, stories, tags, comments, likes, and bookmarks.

This project lives in its own folder at `Documents/practice-mobile`. The API stays in `Documents/practice-backend`.

## Prerequisites

- Node.js 20+
- The NestJS API running locally from `Documents/practice-backend`
- Expo Go, an iOS/Android simulator, or a browser

## Configure the API URL

Copy the example env file and adjust it for your target:

```bash
cp .env.example .env
```

| Target | `EXPO_PUBLIC_API_URL` |
| --- | --- |
| iOS Simulator / Expo Web | `http://localhost:3000` (default) |
| Android emulator | `http://10.0.2.2:3000` |
| Physical device on the same LAN | `http://<YOUR_LAN_IP>:3000` |

Restart Expo after changing `.env`.

## Start the backend and the app

From the backend folder:

```bash
cd /Users/avisek/Documents/practice-backend
pnpm install
pnpm start:dev
```

In a second terminal:

```bash
cd /Users/avisek/Documents/practice-mobile
npm install
npx expo start
```

Then open iOS (`i`), Android (`a`), or web (`w`). Expo Web is served at [http://localhost:8081](http://localhost:8081). The API allows that origin in development CORS.

## What the app covers

- Public feed with search, tag filters, sort, pagination, pull-to-refresh, and a live `GET /health` badge
- Tag directory, authors directory, and post detail by id
- Markdown rendering plus a Write/Preview editor
- Cover upload/replace/remove (JPEG/PNG/WebP, ≤ 3MB, multipart field `file`)
- Drafts, published stories, bookmarks, likes, comments
- Login, signup, secure token storage, single-flight refresh rotation
- Profile, change password, session list/revoke, logout, logout-all

Guests can browse published posts, tags, and authors without signing in.

The app talks to the backend through API endpoints only. Stories open by post id.

## Typecheck

```bash
npx tsc --noEmit
```
