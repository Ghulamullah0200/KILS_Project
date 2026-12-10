# Kryzora Institute of Learning Skills (KILS)

**Tagline:** Innovate | Build | Scale

KILS is a skill-learning and skill-verification platform for students. Students record learning evidence, take timed **3C Tests** (Cognitive, Comprehensive, Confidence calibration), collaborate in **SDLC Student Pools**, and publish a shareable **Skill Dashboard** at `/{username}` that replaces ad-hoc technical portfolios. Peer reviewers and admin-approved HR teams interact with these verified records.

---

## Tech Stack (Vercel Serverless Ready)

- **Framework:** Next.js 15 (App Router), React 19, TypeScript (`strict: true`), Node.js runtime for all database/auth routes
- **Styling & UI:** Tailwind CSS (design tokens in `tailwind.config.ts`), hand-styled Radix UI primitives, `lucide-react`, Recharts, `Source Serif 4` & `Source Sans 3`
- **Database & ORM:** PostgreSQL (Neon / Vercel Postgres / Supabase) + Prisma ORM (`DATABASE_URL` pooled, `DIRECT_URL` direct)
- **Authentication & Security:** Auth.js v5 (Credentials provider, JWT in `httpOnly`, `sameSite=lax` cookies, `bcryptjs` cost 12), Zod validation, React Hook Form, Upstash Redis rate limiting (with PostgreSQL fallback), security headers in `next.config.ts`
- **Files & Email:** Vercel Blob client upload tokens (max 4 MB, PDF/PNG/JPG, plus Proof URL alternative) & Resend SDK (console mock fallback in local dev)
- **Testing & Observability:** Vitest, Playwright, ESLint, Prettier, `@vercel/analytics`, `@vercel/speed-insights`

---

## Local Development Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your PostgreSQL connection strings and `AUTH_SECRET`:
   ```bash
   cp .env.example .env
   ```
   *(For quick local PostgreSQL without Docker, you can run `npx prisma dev -n kils` in a separate terminal and use its printed connection string for `DATABASE_URL` and `DIRECT_URL`.)*

3. **Run Prisma migrations and seed demo data:**
   ```bash
   npx prisma migrate dev
   SEED_DEMO=true npm run db:seed
   ```
   > **Warning:** **NEVER** set `SEED_DEMO=true` on a real production database. The seed script exits without modifying anything unless `SEED_DEMO=true`.

4. **Start the development server:**
   ```bash
   npm run dev
   ```

5. **Run unit tests and checks:**
   ```bash
   npm test
   npm run typecheck
   npm run lint
   ```

---

## Environment Variables (`.env.example`)

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Pooled PostgreSQL connection string for serverless queries |
| `DIRECT_URL` | Direct PostgreSQL connection string for `prisma migrate` |
| `AUTH_SECRET` | Random 32+ byte secret used by Auth.js v5 (`openssl rand -base64 32`) |
| `AUTH_URL` | Canonical auth base URL (e.g. `https://your-domain.com`) |
| `NEXT_PUBLIC_APP_URL` | Public site URL used for shareable `/{username}` links and reset links |
| `RESEND_API_KEY` | Resend API key (if omitted, emails log to server console in mock mode) |
| `EMAIL_FROM` | Sender address for transactional emails |
| `CONTACT_NOTIFY_EMAIL` | Optional destination email for Contact Us alerts (never hardcoded) |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob token for certificate/project file uploads (4 MB PDF/PNG/JPG) |
| `UPSTASH_REDIS_REST_URL` | Upstash Redis REST URL for rate limiting (falls back to PostgreSQL if omitted) |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST token |
| `SEED_DEMO` | `"true"` or `"false"` — must stay `"false"` in production |

---

## Demo Accounts (Seeded when `SEED_DEMO=true`)

Password for all demo accounts: **`Demo@12345`**

| Role | Email | Username | Notes |
| --- | --- | --- | --- |
| Admin | `admin@kils.test` | `kils-admin` | Full moderation, HR approvals, inboxes, question bank, audit log |
| Student 1 | `student1@kils.test` | `aarav-mehta` | Advanced Web Dev, Reviewer Mode unlocked, Open to HR |
| Student 2 | `student2@kils.test` | `maya-lin` | Beginner UI/UX Design, Pool member |
| Reviewer | `reviewer1@kils.test` | `rohan-kapoor` | Professional Web Dev, published sample review |
| HR | `hr1@kils.test` | `elena-vance` | Approved HR account with candidate search & shortlist |

---

## Step-by-Step Vercel Deployment

1. **Create a free PostgreSQL database** (Neon recommended) and copy both the **pooled** connection string (`DATABASE_URL`) and the **direct** connection string (`DIRECT_URL`).
2. **Push this repository to GitHub** and import the project in Vercel (Framework Preset: **Next.js**).
3. **Add all environment variables** from `.env.example` in Vercel Project Settings (`DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `AUTH_URL`, `NEXT_PUBLIC_APP_URL`, etc.). Keep `SEED_DEMO="false"` in production.
4. **Set the Vercel Build Command** to:
   ```bash
   prisma generate && prisma migrate deploy && next build
   ```
5. *(Optional, for a demo deployment only)* Run the seed **once** locally against the hosted database with `SEED_DEMO=true`, then immediately unset/disable `SEED_DEMO`:
   ```bash
   SEED_DEMO=true DATABASE_URL="<hosted-url>" DIRECT_URL="<hosted-direct-url>" npm run db:seed
   ```
6. **Add your custom domain** in Vercel and update `NEXT_PUBLIC_APP_URL` and `AUTH_URL` to match `https://your-domain.com`, so shared profile links resolve cleanly to `https://your-domain.com/{username}`.
7. Confirm there is no local disk storage, in-memory state, or long-running background process dependencies—all routes run statelessly on Vercel serverless Node.js functions.

---

## Mocked / Fallback Capabilities in Prototype

- **Transactional Email (Resend):** When `RESEND_API_KEY` is empty, password reset links, HR approval notices, and Contact Us notifications are logged cleanly to the server console (`[KILS EMAIL MOCK MODE]`).
- **Rate Limiting (Upstash Redis):** When `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` are omitted, rate limiting automatically falls back to PostgreSQL (`RateLimitEntry` table) so local and serverless deployments work without extra configuration.
- **File Uploads (Vercel Blob):** When `BLOB_READ_WRITE_TOKEN` is omitted, the Evidence form informs the user and accepts the always-available **Proof URL** alternative.

---

## Recommended Next Steps

1. Connect a production **Resend** verified sending domain, **Vercel Blob** store, and **Upstash Redis** instance via Vercel Integrations.
2. Expand the 3C Question Bank via `/admin/questions` for **Data & Applied AI** and additional skill tracks.
3. Add admin UI controls for creating new Student Pools and editing pool milestones directly in `/admin`.
4. Add automated CI workflows running `npm run typecheck`, `npm run lint`, `npm test`, and Playwright E2E checks on pull requests.
