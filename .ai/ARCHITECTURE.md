# ARCHITECTURE.md — Application Architecture

## Overview

This is a **frontend-only, single-page application (SPA)** with no backend server. There is no Express/Node server running alongside the React app. External services (Firebase Auth, Firebase Firestore, GitHub raw content) are accessed directly from the browser.

```
Browser
  │
  └─► React SPA (webpack-dev-server / static build)
        │
        ├─► Firebase Firestore (portfolio/data) — primary portfolio content
        ├─► Remote JSON (GitHub raw) — fallback portfolio content
        ├─► Firebase Auth (Google Sign-In) — /admin authentication
        ├─► Firebase Firestore (contactMessages) — contact form submissions
        └─► External Embeds (GitHub Streak stats image)
```

## Monorepo Structure (Nx Workspace)

```
New-Portfolio/                    ← Nx workspace root
├── .ai/                          ← AI context documentation (this folder)
├── web/                          ← Main React application (sole active project)
│   ├── src/
│   │   ├── app/                  ← Root App component
│   │   │   ├── app.tsx           ← App shell, routes, data fetching, dark mode logic
│   │   │   ├── app.spec.tsx      ← Unit tests for App and /admin route
│   │   │   └── nx-welcome.tsx    ← UNUSED — leftover from Nx scaffold
│   │   ├── components/           ← UI section components (flat, no subdirs)
│   │   │   ├── Admin.tsx         ← /admin panel (Google Auth + Firestore editor)
│   │   │   ├── Admin.spec.tsx    ← Unit tests for Admin component
│   │   │   ├── Header.tsx
│   │   │   ├── Hero.tsx
│   │   │   ├── Skills.tsx
│   │   │   ├── Projects.tsx
│   │   │   ├── OtherProjects.tsx
│   │   │   ├── Tools.tsx
│   │   │   ├── Contact.tsx
│   │   │   └── Footer.tsx
│   │   ├── store/                ← Zustand global state
│   │   │   └── skillsStore.ts    ← Single store + PortfolioData TypeScript types
│   │   ├── data/                 ← Local data fixture
│   │   │   └── db.json           ← Local portfolio seed / fallback fixture
│   │   ├── hooks/                ← EMPTY — was planned for useApi hook
│   │   ├── assets/               ← Static assets
│   │   │   └── hero_img.png      ← Hero section profile image (~1.5MB)
│   │   ├── utils/
│   │   │   ├── constants.ts      ← DB_URL for fallback GitHub raw JSON source
│   │   │   ├── firebase.ts       ← Firebase app, Firestore, Auth & Google provider
│   │   │   ├── portfolioService.ts      ← Firestore/GitHub/local data loader & saver
│   │   │   └── portfolioService.spec.ts ← Unit tests for validation & normalization
│   │   ├── main.tsx              ← React entry point, BrowserRouter wrapper
│   │   ├── styles.css            ← Global CSS (Tailwind + Font Awesome imports)
│   │   └── index.html            ← HTML shell
│   ├── .env                      ← Firebase secrets (git-ignored)
│   ├── .env.example              ← Template for Firebase env vars
│   ├── webpack.config.js         ← Webpack config + env injection via DefinePlugin
│   └── tailwind.config.js        ← Tailwind CSS config (darkMode: 'class')
├── web-e2e/                      ← Cypress E2E tests (scaffold only, no tests written)
├── package.json                  ← Root workspace scripts + dependencies
├── nx.json                       ← Nx configuration + plugin definitions
├── tsconfig.base.json            ← Shared TypeScript base config
└── eslint.config.mjs             ← Root ESLint config (Nx flat config)
```

## Frontend Architecture

### Component Hierarchy

```
main.tsx
  └── BrowserRouter
        └── App (app.tsx)
              ├── Route "/admin" → Admin (Google Auth + Firestore editor)
              └── Route "/", "*"
                    ├── Header           ← sticky nav, dark mode toggle, mobile hamburger
                    ├── Hero             ← profile image, bio, resume/project CTAs, socials
                    ├── Skills           ← 6 category cards with skill chips
                    ├── Projects         ← filters type="featured" from projects array
                    ├── OtherProjects    ← filters type="others" from projects array
                    ├── Tools            ← filters type="tools" from projects array
                    ├── Contact          ← controlled form → Firebase Firestore
                    └── Footer           ← quick links + GitHub streak image
```

### Data Flow

```
App.tsx (mount) → loadPortfolioData()
  │
  ├── 1. Firebase Firestore (portfolio/data) → 'firestore'
  ├── 2. Fallback: fetch(DB_URL)             → 'github-raw'
  └── 3. Fallback: local db.json             → 'local-fallback'
                                               │
                                               ▼
                                    Zustand skillsStore
                                               │
                          ┌────────────────────┼────────────────────┐
                          ▼                    ▼                    ▼
                        Hero              Skills           Projects / OtherProjects / Tools
                   (skillsData.URLs)  (skillsData.skills)  (skillsData.projects)
```

### State Management

- **Zustand** (`web/src/store/skillsStore.ts`) — single global store
- Shape: `{ skillsData: PortfolioData | null, dataSource: DataSourceOrigin | null, setSkillsData: (data, source?) => void }`
- All data is loaded once at app mount (or updated immediately when saved in `/admin`) and shared across all components via `useSkillsStore`

### Routing

- `react-router-dom` v6 `<Routes>` is active in `app.tsx`:
  - `/admin`: renders `Admin` component
  - `/`, `*`: renders portfolio using `loadPortfolioData()`
- `historyApiFallback` in webpack and `vercel.json` rewrites handle SPA client-side routing

## External Services / Integrations

| Service | Purpose | Config |
|---------|---------|--------|
| **Firebase Firestore** | Primary portfolio data (`portfolio/data`) + contact form (`contactMessages`) | `web/.env` + `web/src/utils/firebase.ts` |
| **Firebase Auth** | Google Sign-In for `/admin` panel | `web/.env` + `web/src/utils/firebase.ts` |
| **GitHub Raw** | Fallback portfolio data source | `web/src/utils/constants.ts` → `DB_URL` |
| **GitHub Streak Stats** | Embedded image in Footer | Hardcoded URL in `Footer.tsx` |
| **Unsplash** | Project card images | URLs in portfolio data |
| **Font Awesome 7** | Social and UI icons | npm package imported in `styles.css` |

## Build & Bundler

- **Webpack** with `NxAppWebpackPlugin` and `NxReactWebpackPlugin`
- Babel compiler (not SWC) for transpilation
- SVGR is available for SVG-as-components (not currently used)
- `DefinePlugin` injects Firebase env vars at build time as `process.env.*`
- Output: `web/dist/`
- Dev server port: **4500**
- Production: output hashing enabled; optimization enabled
