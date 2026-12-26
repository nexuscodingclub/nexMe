# AGENTS.md

Rules for any AI agent working in this repository. Read this first, every time.

## Project

**Session Pass Studio** (working name): a web app where organisers create sessions and unlock codes, and attendees use a code to make a shareable post card or completion certificate.

## Read before writing code

1. This file
2. `docs/project-doc.md`: goals, scope, acceptance criteria
3. The spec for the current phase in `docs/specs/`
4. Only what the task touches: `architecture.md`, `data-model.md`, `api-contract.md`, `design-system.md`, `code-quality.md`, `security-privacy.md`, `testing.md`, `operations.md`

If documents disagree: phase spec, then `security-privacy.md`, then `project-doc.md`, then the rest. Report the conflict.

## How to work

- One phase at a time. Never start the next phase without being asked.
- Before coding, post a short plan: files to add or change, and open questions. Wait for approval.
- Framework versions move quickly. Check the official docs for the version you install. Do not rely on memory for Next.js, Supabase or Prisma APIs.
- Ask before adding a dependency. Say what it does, its licence and its size.
- After each phase, update `docs/progress-tracker.md`. Record real decisions in `docs/decisions.md`.
- Report only what you actually ran. If a check was not run, say so.

## Non-negotiable rules

1. Every permission and code check happens on the server. The browser is never trusted.
2. Never expose `SUPABASE_SECRET_KEY`, database URLs or `COOKIE_SECRET` to the client.
3. Only `server/repositories/` talks to the database.
4. Every request body, query and route parameter is validated with Zod.
5. Claiming a card is one database transaction and is safe to repeat.
6. Never store generated card images or profile photos.
7. Never log emails, access codes, tokens or cookies.
8. Card layout is data (`TemplateLayout`), not code per session.
9. Rate-limit and session state live in the database or signed cookies, never in server memory.
10. Everything must run on free tiers with no credit card.
11. Original work only. No copied code, art, posters, fonts or wording. Fonts need an open licence, kept beside the font file.
12. Accessible and usable at 375px.

## Stop and ask when

- A change needs a new dependency, paid service or schema change outside the phase spec.
- A spec is impossible, contradictory or unsafe.
- You need a secret, account or dashboard setting from the operator.
- You are about to delete data, rewrite history or change an applied migration.

## Commands

```bash
npm run dev         # local server
npm run lint        # ESLint
npm run typecheck   # tsc --noEmit
npm run test        # unit and integration tests
npm run test:e2e    # Playwright
npm run build       # production build
```

## Definition of done

- Every item in the phase's acceptance check passes.
- `lint`, `typecheck`, `test` and `build` pass with no errors.
- No console errors in the browser.
- Docs match the code.
- The reply lists what was done, what was not, and what the operator must do.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
