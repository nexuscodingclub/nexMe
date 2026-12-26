# Session Pass Studio

Create shareable session post cards and certificates with a code from the speaker.

> Working name. Built by NEXUS, the coding club of SCET, Hyderabad.

## How it works

1. An organiser creates a session and picks a card design.
2. The app generates two codes: **attending** (shared before the session) and **completion** (revealed by the speaker at the end).
3. An attendee enters a code and signs in with LinkedIn.
4. They add their branch and LinkedIn URL and preview the card.
5. They download it. Completion certificates have a public verification page.

## Stack

Next.js (App Router), TypeScript, Tailwind CSS, HTML Canvas, Supabase (Postgres, Auth, Storage), Prisma, Zod, Vitest, Playwright, Vercel.

## Status

See `docs/progress-tracker.md`. Commands below work once Phase 1 is complete.

## Run it locally

Needs Node.js (current LTS), Git and a free Supabase project for development.

```bash
git clone <repo-url>
cd nexme
pnpm install
cp .env.example .env.local    # fill in the values
pnpm exec prisma generate
pnpm exec prisma migrate deploy
pnpm dev                      # http://localhost:3000
```

Prisma 7 reads `prisma.config.ts`, which loads `.env.local` first (falling back to `.env`) using Node's built-in `process.loadEnvFile`. Use `pnpm` for all scripts (`pnpm run lint`, `pnpm run typecheck`, `pnpm run test`, `pnpm run test:e2e`, `pnpm run build`).

## Environment variables

| Name | What it is | Secret |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | No |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key | No |
| `SUPABASE_SECRET_KEY` | Server-only Supabase key | **Yes** |
| `DATABASE_URL` | Pooled connection used by the app | **Yes** |
| `DIRECT_URL` | Direct connection used for migrations | **Yes** |
| `APP_URL` | Public address of the app | No |
| `OWNER_EMAIL` | First owner account | No |
| `COOKIE_SECRET` | 32+ random characters | **Yes** |
| `ENABLE_DEV_LOGIN` | `true` only on a development machine or test project | No |

The LinkedIn client ID and secret go in the Supabase dashboard, not in this app.

## Folders

```
app/           pages and API routes
features/      UI grouped by feature
server/        auth, services, repositories
lib/           render engine, codes, validation, config
prisma/        schema, migrations, seed
public/        fonts, built-in backgrounds
tests/         unit, integration, end to end
docs/          everything you need before changing code
```

## New to the project?

Read `docs/project-doc.md`, then `docs/architecture.md`, then `docs/code-quality.md`.

- Branch from `main`: `feat/short-name` or `fix/short-name`.
- Keep pull requests small and get one review.
- Before pushing: `npm run lint && npm run typecheck && npm run test && npm run build`.
- Never commit `.env*` files or real attendee data.

## Documents

| File | Read it for |
|---|---|
| `AGENTS.md` | Rules for AI agents |
| `docs/project-doc.md` | Goals and scope |
| `docs/architecture.md` | How the system fits together |
| `docs/data-model.md` | Tables and the claim transaction |
| `docs/api-contract.md` | Routes, inputs, errors |
| `docs/design-system.md` | Colours, type, screens, card templates |
| `docs/code-quality.md` | How code is written here |
| `docs/security-privacy.md` | Threats and rules |
| `docs/testing.md` | What is tested and how |
| `docs/operations.md` | Deploying and running an event |
| `docs/decisions.md` | Why things are the way they are |
| `docs/launch-checklist.md` | Before going live |
| `docs/specs/` | Build phases |
