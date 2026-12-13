# Salt and Lamp United — Project Checklist

> Living tracker for outstanding work. Tick boxes as items land. Keep this file in sync with PRs/commits.

## How to read

- **[ ]** = todo | **[x]** = done | **◐** = in progress / partial
- Sections match the phases in `saltandlampunited-website.md` plus new features added since.

---

## 0. Homepage presentation & storytelling

**Done so far (see git history):**

- [x] Scripted, animated homepage — LIGHT → COMMUNITY → GROWTH → GATHER → MISSION → INVITATION
- [x] GSAP + ScrollTrigger + Lenis smooth scroll, `prefers-reduced-motion` respected
- [x] Recurring warm "light" motif travels the page; scroll-progress light bar
- [x] Group cards with per-group treatments (Teens glow / Worship waveform / Tweens particles)
- [x] Events as a scroll-lit timeline; Scripture as a cinematic pause
- [x] Server-clock December Christmas decor (`src/lib/season.ts`, `ChristmasDecor.tsx`, `MainSiteChrome.tsx`) — pure-CSS fairy lights & falling snowfall in `Asia/Manila` December with `prefers-reduced-motion` support
- [ ] QA re-review of the redesigned homepage after updated photos/logos land

---

## 1. Brand assets, imagery & favicon

- [x] **Migrate brand assets → `public/images/`**
- [x] Update references from `/brand/...` → `/images/...`
- [x] Add a **favicon** (`public/icons/slu-32.png`, `public/icons/slu-180.png`)
- [x] **Official SLU photos** uploaded & referenced
- [ ] **New logo assets** — awaiting updated logo files from James to swap existing SVG/PNG marks

---

## 2. Authentication & RBAC

- [x] Implement NextAuth v5 Credentials provider (scrypt-hashed password, `src/lib/auth.ts`)
- [x] Add password hashing (`src/lib/password.ts`) + seed admin account (`prisma/seed.ts`, `npm run db:seed`)
- [x] Build `/login` page (design-matched, hidden — not linked in nav)
- [x] Build **sign-out** (admin layout shows session user + Sign out button)
- [x] Protect `/admin/**` server-side (`src/app/admin/layout.tsx`) + cookie guard & CSP/security headers in `src/middleware.ts`
- [x] Role & permission handling (`RoleConfig`, `src/lib/permissions.ts`, `requirePermission` / `requireRole` across admin APIs)
- [x] `useSearchParams` on `/login` wrapped in `<Suspense>`
- [x] Audit-log login/logout and admin CRUD events (`src/lib/audit.ts`)
- [x] Set `AUTH_SECRET` in `.env.local` + Vercel, `db:push`, and `db:seed`
- [ ] Authy TOTP on long inactivity (planned; optional now)

---

## 3. Admin panel

- [x] Admin CRUD pages wired to `/api/...` (`events`, `devotionals`, `groups`, `leaders`, `testimonies`, `pubmats`, `fellowship-guides`, `roles`, `users`, `translations`)
- [x] Admin dashboard — live summary stats & recent activity from DB (`src/app/admin/page.tsx`)
- [x] **File upload UI** (`src/components/ui/FileUpload.tsx` + `/api/upload` over Vercel Blob)
- [x] Rich-text editor (`src/components/editor/RichTextEditor.tsx` with Quill)
- [x] Testimony **approve/reject** workflow (`src/app/admin/testimonies/page.tsx` + `/api/testimonies/[id]`)
- [x] Settings & `SiteConfig` CRUD (`/admin/settings/site-config`, `notifications`, `advanced`, `profile`, `team`)
- [x] Audit log viewer wired to `/api/audit` (`src/app/admin/audit/page.tsx`)
- [x] Database table viewer (`src/app/admin/database/page.tsx` + `/api/database`, with `session.token` stripped)
- [x] Admin-only Gemini AI Models & Routing console (`/admin/ai` + `/api/admin/gemini-models`)
- [ ] **File download/list** endpoint (Blob list/delete management in admin)

---

## 4. Public pages (database-driven)

- [x] Home "Upcoming Events" (`UpcomingEvents.tsx`) + `events/page.tsx` — fetch `/api/events`
- [x] `resources/page.tsx` — fetches `/api/devotionals`, `/api/testimonies`, `/api/pubmats`, `/api/fellowship-guides`; detail routes under `resources/[resource_material]/[resource_id]`
- [x] Contact page (`src/app/contact/page.tsx`) — embedded Google Form + SLU contact details
- [x] Privacy & Terms pages (`/privacy`, `/terms`)
- [ ] Verify `groups/page.tsx` & `about/page.tsx` leaders are fully DB-driven where desired

---

## 5. AI assistant (Gemini)

- [x] `GEMINI_API_KEY` configured & `/chat` wired to `/api/chat` + conversation persistence (`/api/chat/conversations`)
- [x] **4-pattern routing & cascading engine** (`src/lib/gemini.ts`): Model Routing, Complexity-Based Routing (`simple` → `flash-lite`, `complex` → `flash`), Dynamic Model Selection via operational `SiteSetting` registry, and downward free-tier Cascading fallback + reactive self-healing
- [x] **Weekly operational model probe cron** (`/api/cron/gemini-models` + `vercel.json` `0 0 * * 0` using `SALTANDLAMPUNITED_CRONSECRET` / `CRON_SECRET`)
- [x] **Admin-only AI diagnostics panel** (`/admin/ai` + `/api/admin/gemini-models`)
- [ ] **SLU-only scope guard**: tier-2 pre-filter before Gemini call (system prompt exists)
- [ ] Rate limiting / max 20 messages per session on `/api/chat`
- [ ] Optional: pull live DB context (events/groups) into the RAG prompt

---

## 6. Auto-translation — Tagalog / English

- [x] `next-intl` cookie-persisted locale (`en` / `fil`) with `messages/en.json`, `messages/fil.json`, and DB `Translation` overrides (`src/i18n/request.ts`)
- [x] Language switcher (`LanguageSwitcher.tsx`) + `/admin/translations` editor (`/api/translations`)

---

## 7. Bible feature

- [x] `/bible` page + `src/lib/youversion.ts` (book/chapter picker + reading view)
- [ ] Review licensing / translation options (WEB/KJV vs. licensed NIV/ESV)

---

## 8. Files — upload / download

- [x] `/api/upload` (Vercel Blob, 4MB limit, permission-gated & audit-logged)
- [ ] Add Blob **list/delete** endpoints for admin file management

---

## 9. Facebook feed

- [x] `src/lib/facebook.ts`, `/api/facebook`, and `FacebookSection.tsx` implemented
- [ ] Verify production Graph/oEmbed token & App Review status if needed

---

## 10. Analytics, audit & privacy

- [x] `src/lib/audit.ts` wired across all admin CRUD API routes + `/admin/audit` viewer
- [ ] Wire `VisitorLog` tracking & geo capture (`src/lib/geo.ts`)
- [ ] Privacy: hash IPs after 30 days, purge visitor logs after 90 days
- [ ] Add rate limiting on `POST /api/prayer-requests`

---

## 11. Deployment & environment

- [x] Vercel project configured (`vercel.json`) with weekly Gemini probe cron
- [x] Env vars documented:
  - `SALTANDLAMPUNITED_DATABASE_URL`
  - `BLOB_READ_WRITE_TOKEN`
  - `GEMINI_API_KEY`
  - `AUTH_SECRET`
  - `SALTANDLAMPUNITED_CRONSECRET` & `CRON_SECRET`
- [x] Migrate ESLint 9 flat config (`eslint.config.mjs`) so `npm run lint` passes non-interactively (`npm run lint` → 0 errors)
- [ ] Confirm `prisma generate` runs cleanly on every Vercel build (`postinstall` in `package.json`)

---

## 12. Polish & QA

- [ ] Dark mode support
- [ ] Accessibility pass (contrast, focus rings, labels, keyboard nav) — Lighthouse
- [ ] Mobile audit 375/768/1024/1440
- [ ] Final walkthrough of every route incl. admin + chat + December decor
