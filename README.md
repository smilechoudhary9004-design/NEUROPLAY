# NEUROPLAY

**THINK SMARTER. PLAY TOGETHER.**

NEUROPLAY is a full-stack, responsive, futuristic social multiplayer brain-gaming platform combining six cognitive games, real-time multiplayer rooms, friends, permanent groups, profile analytics, notifications, and LiveKit WebRTC voice chat.

## Architecture & Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Vite, Recharts
- **Authentication & Database**: Firebase Authentication (Google Sign-In & Email/Password), Cloud Firestore, optional Firebase Realtime Database presence (`src/lib/presence.ts`), and Firebase Storage image uploads (`src/lib/storage.ts`)
- **Voice Chat**: LiveKit Cloud (`livekit-client`) with WebRTC — tokens are signed server-side only after verifying the caller's Firebase Auth ID token
- **Backend / Preview Server**:
  - **Local / AI Studio Preview**: Express + WebSocket (`/ws`) + Vite middleware in `server.ts`
  - **Cloudflare Pages Deployment**: `functions/api/*` (Cloudflare Pages Functions using Web Crypto RS256 Firebase token verification & HS256 LiveKit JWT signing), `wrangler.toml`, and `public/_redirects`

## Six Playable Games (Solo + Multiplayer, Easy/Medium/Hard)

1. **GK Challenge** — India-focused General Knowledge across 8 categories (History, Geography, Polity, Culture, Science, Sports, Economy, Current Affairs)
2. **Math Mania** — Procedurally generated arithmetic (Addition, Subtraction, Multiplication, Division, Missing Numbers, Mixed)
3. **English Arena** — Grammar, Vocabulary, Synonyms, Antonyms, Spellings, Fill in the Blanks, Sentence Correction with explanations
4. **Word Quest** — Dual mode: timed Word Scramble & interactive intersecting Crossword Puzzle
5. **Memory Match** — Card-matching grids: Easy (4 pairs), Medium (8 pairs), Hard (12 pairs)
6. **Logic Detective** — Verified mystery deduction scenarios with clues, hints, and full proofs

## Required Environment Variables & Secrets

Copy `.env.example` for local development, or configure these in **Cloudflare Dashboard → Pages → Settings → Environment Variables** (mark private keys as encrypted Secrets):

| Variable | Scope | Purpose |
| --- | --- | --- |
| `VITE_FIREBASE_API_KEY` | Frontend (build-time) | Firebase web app API key for your existing Firebase project |
| `VITE_FIREBASE_AUTH_DOMAIN` | Frontend (build-time) | Firebase Auth domain (`<project>.firebaseapp.com`) |
| `VITE_FIREBASE_PROJECT_ID` | Frontend (build-time) | Your existing Firebase project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Frontend (build-time) | Firebase Storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Frontend (build-time) | Firebase messaging sender ID |
| `VITE_FIREBASE_APP_ID` | Frontend (build-time) | Firebase web app ID |
| `VITE_FIREBASE_DATABASE_URL` | Frontend (optional) | Enables Firebase Realtime Database `onDisconnect` presence |
| `FIREBASE_PROJECT_ID` | Server / Cloudflare | Must match `VITE_FIREBASE_PROJECT_ID`; verifies Firebase ID tokens in `/api/voice/token`, `/api/rooms/validate`, and `/api/matches/score` |
| `LIVEKIT_URL` | Server / Cloudflare Secret | LiveKit Cloud WebSocket URL (`wss://<project>.livekit.cloud`) |
| `LIVEKIT_API_KEY` | Server / Cloudflare Secret | LiveKit API key (never exposed to browser) |
| `LIVEKIT_API_SECRET` | Server / Cloudflare Secret | LiveKit API secret (never exposed to browser) |

## Firebase Setup

1. Enable **Google** and **Email/Password** in **Firebase Console → Authentication → Sign-in method** for your existing project.
2. Add your deployed Cloudflare Pages domain (`*.pages.dev` or custom domain) under **Authentication → Settings → Authorized domains**.
3. Deploy `firestore.rules` to your existing Firestore database (`firebase deploy --only firestore:rules --project <YOUR_PROJECT_ID>`).
4. *(Optional)* Enable **Realtime Database** and set `VITE_FIREBASE_DATABASE_URL` for `onDisconnect` presence.
5. *(Optional)* Enable **Firebase Storage** to support custom uploaded avatars/group banners alongside built-in geometric avatar presets.

## LiveKit Cloud Voice Setup

1. Create a project at LiveKit Cloud and copy the WebSocket URL, API Key, and API Secret.
2. Add `LIVEKIT_URL`, `LIVEKIT_API_KEY`, and `LIVEKIT_API_SECRET` to your server environment / Cloudflare Pages Secrets.
3. Restart the server or redeploy Pages — Group and Room voice channels activate automatically.

## Cloudflare Pages Deployment

This project targets **Cloudflare Pages** (not Workers) because `functions/api/*` are Pages Functions and `vite build` outputs a static SPA to `dist/`.

- **Build command**: `npm run build:pages` *(or `npm run build`)*
- **Build output directory**: `dist`
- **Deploy command**: `npx wrangler pages deploy dist` *(leave blank if using native Cloudflare Pages Git integration; do **not** use `npx wrangler deploy`, which is for Workers)*

CLI deploy:

```bash
npm install
npm run build:pages
npx wrangler pages deploy dist
```

`functions/` is deployed automatically alongside `dist/` as Cloudflare Pages Functions:
- `GET /api/health`
- `GET /api/voice/status`
- `POST /api/voice/token` *(requires Firebase Bearer ID token)*
- `POST /api/rooms/validate` *(requires Firebase Bearer ID token)*
- `POST /api/matches/score` *(requires Firebase Bearer ID token)*

> **Note on Real-Time WebSockets**: Cloudflare Pages Functions are stateless HTTP endpoints; for persistent stateful WebSocket multiplayer rooms (`server.ts`), deploy `server.js` on a Node.js host or migrate room state to Cloudflare Durable Objects / Firebase Realtime Database when hosting exclusively on Cloudflare.

## Contact

`smilechoudhary9004@gmail.com`
