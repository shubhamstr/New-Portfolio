# PROJECT.md — Project Overview

## Purpose

A personal developer portfolio website for **Shubham Sutar**, a Full Stack Developer with 5+ years of experience. The portfolio acts as a professional online presence and showcase for skills, projects, developer tools, and a contact form.

## Business Domain

- **Type**: Static/semi-dynamic personal portfolio website
- **Owner**: Shubham Sutar (Full Stack Developer)
- **Target Audience**: Recruiters, hiring managers, potential collaborators, fellow developers

## Major Functionality

| Section            | Description                                                                         |
|--------------------|-------------------------------------------------------------------------------------|
| **Hero**           | Intro with name, title, bio, resume link, and 14 social profile links               |
| **Skills**         | Categorized skill bars: Frontend, Backend, Database, Tools, Concepts, Cloud, Others |
| **Projects**       | Featured projects grid (type: `"featured"`)                                         |
| **Other Projects** | Secondary projects grid (type: `"others"`)                                          |
| **Tools**          | Developer tools built by Shubham (type: `"tools"`)                                  |
| **Contact**        | Contact form that writes submissions to Firebase Firestore                          |
| **Admin (`/admin`)**| Minimal CMS gated by Firebase Google Auth to edit and publish portfolio data to Firestore |
| **Footer**         | Quick links + GitHub streak stats widget (external image)                           |
| **Dark Mode**      | Toggle between light/dark themes, persisted via `localStorage`                      |

## Content Source Strategy

Portfolio content (skills, URLs, projects) is loaded **Firestore-first** with automatic fallbacks:

- **Primary source**: Firebase Firestore document `portfolio/data` (managed via `/admin`)
- **Fallback remote source**: `https://raw.githubusercontent.com/shubhamstr/New-Portfolio/refs/heads/main/web/src/data/db.json`
- **Local seed / fallback**: `web/src/data/db.json`

## Current Status

- **Active / Functional** — portfolio and `/admin` panel are operational
- Firebase Auth (Google) + Firestore integration gracefully degrades when unconfigured
- `BrowserRouter` + `<Routes>` in `app.tsx` handles `/`, `/admin`, and `*`
- `StrictMode` is intentionally commented out in `main.tsx`

## Known Technical Debt / Areas Needing Review

| Issue | Location |
|-------|----------|
| `any` types in legacy components | Older section components — suppressed with eslint-disable comments (`skillsStore.ts` and `Admin.tsx` are strictly typed) |
| Unused file (31KB) | `web/src/app/nx-welcome.tsx` — still exists, never rendered |
| Empty directory | `web/src/hooks/` — was intended for `useApi`, now unused |
| Hidden UI via CSS | Phone number in `Contact.tsx`, some Footer social icons use `hidden` class instead of removal |
| No form validation | `Contact.tsx` — no client-side validation beyond HTML `type="email"` |
| Console logs in production | `Contact.tsx` — `console.log` on form submit |
