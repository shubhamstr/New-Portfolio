# API.md — API Architecture

## Overview

This project has **no custom backend API**. All data interactions are with external services accessed directly from the browser (client-side only).

---

## External Data Sources

### 1. Portfolio Content (`portfolioService.ts`)

| Attribute | Detail |
|-----------|--------|
| **Primary Source** | Firebase Firestore (`portfolio/data` via `getDoc` / `setDoc`) |
| **Fallback Source** | Public HTTP GET (`DB_URL` in `web/src/utils/constants.ts`) → local `web/src/data/db.json` |
| **Defined in** | `web/src/utils/portfolioService.ts` → `loadPortfolioData()`, `savePortfolioToFirestore()` |
| **Called from** | `web/src/app/app.tsx` (read on mount) and `web/src/components/Admin.tsx` (read/write) |
| **When called** | On mount (`loadPortfolioData()`), or manually in `/admin` |
| **Response** | Normalized `PortfolioData` (`{ skills, URLs, projects }`), stored in Zustand `skillsStore` |
| **Error handling** | `try/catch` per source with automatic fallback to GitHub raw JSON and local `db.json` |

**Load chain in `portfolioService.ts`**:
1. Try `fetchPortfolioFromFirestore()` (`portfolio/data`) → if exists, return (`'firestore'`)
2. Else try `fetch(DB_URL)` → if `res.ok`, return (`'github-raw'`)
3. Else return normalized local `db.json` (`'local-fallback'`)

---

### 2. Firebase Firestore (Contact Form Write)

| Attribute | Detail |
|-----------|--------|
| **SDK** | `firebase` v12 (client SDK) |
| **Operation** | `addDoc` — write only |
| **Collection** | `contactMessages` |
| **Called from** | `web/src/components/Contact.tsx` → `handleSave()` |
| **Auth** | None (anonymous write; relies on Firestore security rules in Firebase Console) |
| **Failure handling** | try/catch — sets `status.type = "error"` with UI message |

**Write pattern**:
```typescript
const resp = await addDoc(collection(firestore, "contactMessages"), {
  fullName: ...,
  email: ...,
  subject: ...,
  message: ...,
  createdAt: serverTimestamp(),
  source: "portfolio-contact-form",
});
```

The `firebaseReady` guard in `firebase.ts` prevents SDK calls when env vars are missing.

---

## Previously Removed API (Technical Context)

Comment remnants throughout the codebase reference a `useApi` hook and an API server:

```typescript
// Former pattern (now removed):
// const { data, loading, callApi } = useApi();
// callApi({ url: "/get/skills", method: "GET" });
// callApi({ url: "/get/projects", method: "GET" });
// callApi({ url: "/get/URLs", method: "GET" });
```

This suggests there was previously a **local Express/Node.js backend server** with these endpoints:
- `GET /get/skills`
- `GET /get/projects`
- `GET /get/URLs`

That server has been **removed** in favor of the GitHub raw JSON approach. The `hooks/` directory is now empty.

---

## Request/Response Patterns

### Portfolio Data Response Shape

```typescript
// Successful fetch of DB_URL returns:
{
  skills: {
    frontend: Array<{ name: string; level: number; visible: boolean }>;
    backend:  Array<{ name: string; level: number; visible: boolean }>;
    database: Array<{ name: string; level: number; visible: boolean }>;
    tools:    Array<{ name: string; level: number; visible: boolean }>;
    concepts: Array<{ name: string; level: number; visible: boolean }>;
    cloud:    Array<{ name: string; level: number; visible: boolean }>;
    others:   string[];
  };
  URLs: Record<string, string>;
  projects: Array<{
    title: string;
    description: string;
    image: string;
    techStacks: string[];
    demoLink: string;
    githubLink: string | string[];
    inProgress?: boolean;
    type: "featured" | "others" | "tools";
  }>;
}
```

---

## Authentication

- **Public portfolio routes (`/`, `*`)**: No authentication required
- **Admin route (`/admin`)**: Firebase Authentication with `GoogleAuthProvider` (`signInWithPopup`) + optional `FIREBASE_ADMIN_UID` client check
- **Firestore writes to `portfolio/data`**: Protected by Firebase Auth + Firestore Security Rules in the Firebase Console
- **Contact form (`contactMessages`)**: Anonymous client-side `addDoc` writes (write-only via Firestore Security Rules)

---

## Error Handling Summary

| Interaction | Error Handling |
|-------------|---------------|
| Portfolio data load (`loadPortfolioData`) | ✅ `try/catch` with Firestore → GitHub raw → local `db.json` fallback |
| Portfolio Firestore write (`savePortfolioToFirestore`) | ✅ Validates schema, catches errors with UI feedback in `Admin.tsx` |
| Firebase Auth (`signInWithPopup` / `signOut`) | ✅ `try/catch` with UI feedback in `Admin.tsx` |
| Firebase Firestore contact write | ✅ `try/catch` with UI feedback in `Contact.tsx` |
| Firebase unconfigured | ✅ Guarded by `firebaseReady` flag |
