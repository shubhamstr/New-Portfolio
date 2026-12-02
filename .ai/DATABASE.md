# DATABASE.md — Data Storage

## Overview

Portfolio content is stored in **Firebase Firestore** (`portfolio/data` document) as the primary live source, with `web/src/data/db.json` (and GitHub raw `DB_URL`) serving as the seed/fallback JSON fixture. Contact form submissions are also persisted to **Firebase Firestore**.

---

## 1. Portfolio Content — Firestore & JSON Schema

### Source Priority
1. **Firestore (primary)**: `portfolio/data` document (loaded when Firebase is configured and document exists)
2. **GitHub Raw (fallback)**: `https://raw.githubusercontent.com/shubhamstr/New-Portfolio/refs/heads/main/web/src/data/db.json`
3. **Local fixture (seed & offline fallback)**: `web/src/data/db.json`

`web/src/data/db.json` defines the canonical JSON schema and can be seeded into Firestore or exported from the `/admin` panel.

### Top-Level Schema

```json
{
  "skills": { ... },
  "URLs":   { ... },
  "projects": [ ... ]
}
```

### `skills` Object

```json
{
  "skills": {
    "frontend":  [ { "name": string, "level": number (0–100), "visible": boolean } ],
    "backend":   [ { "name": string, "level": number, "visible": boolean } ],
    "database":  [ { "name": string, "level": number, "visible": boolean } ],
    "tools":     [ { "name": string, "level": number, "visible": boolean } ],
    "concepts":  [ { "name": string, "level": number, "visible": boolean } ],
    "cloud":     [ { "name": string, "level": number, "visible": boolean } ]
  }
}
```

- `level`: integer 0–100, determines proficiency classification (Advanced: 80%+, Proficient: 65–79%, Familiar: <65%)
- `visible`: boolean — items with `visible: false` are rendered with `class="hidden"` (DOM is present but not shown)
- `tools`: contains all developer workflow, build, container, and editor tooling (migrated from legacy `others` array)

### `URLs` Object

```json
{
  "URLs": {
    "resumeURL": string,
    "githubURL": string,
    "linkedInURL": string,
    "twitterURL": string,
    "codepenURL": string,
    "stackOverFlowURL": string,
    "mediumURL": string,
    "freeCodeCampURL": string,
    "soloLearnURL": string,
    "devToURL": string,
    "leetcodeURL": string,
    "dockerURL": string,
    "hackerEarthURL": string,
    "hackerRankURL": string,
    "bitbucketURL": string,
    "gitlabURL": string,
    "streamlitURL": string
  }
}
```

URLs are consumed by `Hero.tsx` (social icons) and `Tools.tsx` (GitHub link).

### `projects` Array

```json
[
  {
    "title":       string,
    "description": string,
    "image":       string (URL — currently Unsplash images),
    "techStacks":  string[],
    "demoLink":    string | "",
    "githubLink":  string | string[],    ← can be array for multi-repo projects
    "inProgress":  boolean (optional),
    "type":        "featured" | "others" | "tools",
    "visible":     boolean               ← defaults to true; set false to hide without removing
  }
]
```

**`type` field** drives display routing:
- `"featured"` → rendered in `Projects.tsx`
- `"others"` → rendered in `OtherProjects.tsx`
- `"tools"` → rendered in `Tools.tsx`

All three components **iterate the full projects array** and use CSS `hidden` class to filter — this is a known inefficiency (tech debt).

**`githubLink` as array**: `OtherProjects.tsx` handles both `string` and `string[]` — when array, it renders a CSS hover dropdown with multiple "Code N" links.

---

## 2. Firebase Firestore — Contact Form Submissions

### Configuration

Credentials are injected at build time from `web/.env` via webpack `DefinePlugin`:

| Env Variable | Firestore Config Field |
|---|---|
| `FIREBASE_API_KEY` | `apiKey` |
| `FIREBASE_AUTH_DOMAIN` | `authDomain` |
| `FIREBASE_PROJECT_ID` | `projectId` |
| `FIREBASE_STORAGE_BUCKET` | `storageBucket` |
| `FIREBASE_MESSAGING_SENDER_ID` | `messagingSenderId` |
| `FIREBASE_APP_ID` | `appId` |
| `FIREBASE_ADMIN_UID` | Optional admin UID allowlist for `/admin` UI (not part of `firebaseConfig`) |

See `web/src/utils/firebase.ts` for initialization logic. The app checks if all `firebaseConfig` env values are present; if not, `firebaseReady = false` and Firestore/Auth features degrade gracefully.

### Collection: `portfolio` (Document: `data`)

Stores the portfolio JSON payload written from `/admin` via `savePortfolioToFirestore`:

| Field | Type | Notes |
|---|---|---|
| `skills` | object | Categorized skills matching `db.json` |
| `URLs` | object | Social and resume links map |
| `projects` | array | Featured, other, and tool projects |
| `updatedAt` | Timestamp | `serverTimestamp()` set on save |
| `updatedBy` | string \| null | Signed-in admin email, display name, or UID |

> Metadata fields (`updatedAt`, `updatedBy`) are stripped by `normalizePortfolioData` when reading into the app or exporting JSON.

### Collection: `contactMessages`

Documents are created via `addDoc` with the following fields:

| Field | Type | Notes |
|---|---|---|
| `fullName` | string | From form input |
| `email` | string | From form input |
| `subject` | string | From form input; defaults to `"Portfolio contact"` |
| `message` | string | From textarea |
| `createdAt` | Timestamp | `serverTimestamp()` |
| `source` | string | Hardcoded: `"portfolio-contact-form"` |

No Firestore security rules are defined in this repo — **Needs Review**: ensure Firestore rules are configured in the Firebase console to allow only writes (not reads) from the portfolio domain.

### Firebase Initialization Pattern

```typescript
// web/src/utils/firebase.ts
const isConfigured = Object.values(firebaseConfig).every(
  (value) => value && !String(value).startsWith('REPLACE_WITH_')
);

export const firebaseReady = isConfigured;
export const firebaseApp = isConfigured ? initializeApp(...) : null;
export const firestore = firebaseApp ? getFirestore(firebaseApp) : null;
export const firebaseAuth = firebaseApp ? getAuth(firebaseApp) : null;
export const googleProvider = new GoogleAuthProvider();
```

Guards against `getApps()` to avoid double-initialization (important in dev with HMR).

---

## Data Update Workflow

### Live Update via `/admin` (Primary)
1. Navigate to `/admin` and click **Sign in with Google**.
2. On first setup, click **Seed from db.json** to load the initial data if `portfolio/data` doesn't exist yet.
3. Edit Skills, Projects, URLs, or Raw JSON.
4. Click **Save to Firestore** — updates are live immediately with no rebuild/redeploy.
5. Optionally click **Export db.json** to download a copy for backing up `web/src/data/db.json` in Git.

### Fallback Update via GitHub
If Firestore is not configured or `portfolio/data` does not exist, the site falls back to `DB_URL` (`web/src/data/db.json` on `main`).
