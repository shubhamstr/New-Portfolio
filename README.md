# New Portfolio

A personal portfolio website for **Shubham Sutar**, built as an **Nx workspace** with a React front end. The site showcases skills, projects, tools, social links, and a resume, with content driven from a JSON data source.

## Overview

The portfolio is structured as a single-page experience with these sections:

- Hero / intro
- Skills
- Featured projects
- Other projects
- Tools
- Contact
- Footer
- Admin Panel (`/admin`) — Google login via Firebase Auth to manage portfolio content in Firestore

Portfolio content is loaded Firestore-first (`portfolio/data`) with automatic fallbacks to the remote GitHub JSON (`DB_URL` in `web/src/utils/constants.ts`) and local `web/src/data/db.json`.

## Tech Stack

- Nx
- React 19
- TypeScript
- Tailwind CSS
- React Router
- Zustand
- Font Awesome

## Workspace Structure

- `web/` - main portfolio web app
- `api/` - backend/service workspace area
- `packages/` - shared packages and utilities
- `web-e2e/` - end-to-end tests
- `server.md` - server, Docker, and deployment notes

## Getting Started

### Prerequisites

- Node.js 18+ recommended
- npm

### Install dependencies

```sh
npm install
```

### Run the web app

```sh
npm run ui
```

This starts the portfolio app through Nx.

### Build the web app

```sh
npm run build
```

### Run tests

```sh
npm run test
```

## Data Flow

The UI reads portfolio data from the `skills` store and populates it via `web/src/utils/portfolioService.ts`:

- Loads from Firebase Firestore (`portfolio/data`) first, falling back to `DB_URL` (`web/src/utils/constants.ts`) and then local `web/src/data/db.json`

## Deployment Notes

Server, Apache, PM2, and Docker commands are documented in `server.md`.

## Useful Commands

```sh
npx nx graph
npx nx serve web
npx nx build web
npx nx test web
```

## Customization & Admin Panel

To update portfolio content live without redeploying:

1. Enable **Firebase Authentication → Google** and **Firestore** in your Firebase project, and configure `web/.env` (see `web/.env.example`).
2. Visit `/admin`, sign in with Google, and click **Seed from db.json** → **Save to Firestore** on first setup.
3. Edit Skills, Projects, URLs, or Raw JSON in `/admin` and save to Firestore (or use **Export db.json** to back up changes to `web/src/data/db.json`).

To enable contact form persistence and `/admin` in Firebase, update:

- `web/.env`
- `web/src/utils/firebase.ts`

The contact form writes new submissions to the `contactMessages` Firestore collection, and `/admin` reads/writes `portfolio/data`.

To adjust the UI sections, check the components under `web/src/components/`.
