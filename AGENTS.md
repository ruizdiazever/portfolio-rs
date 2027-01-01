# Portfolio

Context for agents working on the live portfolio at
[www.everdev.it](https://www.everdev.it).

This file is the operational entry point. Read it with:

- [DESIGN.md](DESIGN.md): the visual system, components, states and UI rules.
- [docs/skills/SKILLS.md](docs/skills/SKILLS.md): the skill routing map and UI
  review process.
- [docs/agent-readiness.md](docs/agent-readiness.md): the agent-facing surfaces,
  boundaries and machine view design.
- [README.md](README.md): the public description. Keep it short.

DeepSeek Harness loads the root `AGENTS.md` as durable workspace instructions,
then follows the project chain from broad to specific. Keep this file concise;
do not duplicate the design system or the skill instructions.

## Scope

- `frontend/`: the live Astro and Svelte application.
- `api/`: the Rust feedback and visit API.
- `deploy/`: the production Compose stack, Caddy routing and update timer.
- `leptos/`: a legacy implementation. Do not build, test or deploy it.

## Local development

Prerequisites: Node 24, pnpm 10, Rust 1.99 and Docker.

```bash
cp .env.template .env
cp frontend/.env.template frontend/.env
pnpm -C frontend install
docker compose up -d redis
(cd api && cargo run)
pnpm -C frontend dev
```

The frontend runs at `127.0.0.1:4321`. Vite proxies `/api` to
`127.0.0.1:3002`; production Caddy performs the same routing.

## Checks

```bash
scripts/check.sh        # the sides you changed since main
scripts/check.sh all    # both sides
pnpm -C frontend test:e2e   # needs the build that check.sh leaves in dist/
```

Run `scripts/check.sh` before pushing. It covers fmt, clippy and the tests for the
API, and types and build for the frontend. CI also runs the release build and
all of Playwright. Without open network access, the e2e tests that need the font
API, Steam or a GitHub token fail on any branch (about 11), so compare with
`main`.

Add a Playwright test when behavior has a user-visible contract. Use a free port
for local runs (`PORT=4399`), because `4321` and `4322` are often taken.

## Architecture invariants

### Frontend

- Astro renders SSR; Svelte is used for islands and native-like interactions.
  Keep client JavaScript small and justified.
- All network calls go through `frontend/src/common/api.ts` and the server or
  browser wrapper. Include a timeout and surface a typed failure.
- Articles are written in English only; the rest of the site is EN/ZH. Link to
  them through `ARTICLE_LOCALE` and ask `pageLocales()` in
  `src/common/siteRoutes.ts` which languages a page has. `/zh/blog/<article>`
  and `/zh/feed.*` redirect to the English address.
- `CONTACT_EMAIL` never goes into HTML, Markdown or JSON as plain text. The
  contact page assembles it on click and the PDF CV prints it.
- URL builders are request-scoped. Never capture the locale at module load.
- Static JSON is validated once and cached. Do not re-parse it for every call.
- Requests for content come from S3. `public/` is only for root-level files. Game
  capsules come from Steam's CDN and project captures ship with the build;
  those are the only exceptions. The CSP allowlists the external hosts.
- The feedback dialog is a native `<dialog>` with `showModal()`, `autofocus`,
  `closedby` and a backdrop. Do not reintroduce a focus trap or `role="dialog"`.
- `light-dark()` tokens and the `<meta name="color-scheme">` element own the
  color scheme. Never hardcode a root light or dark scheme.
- The API is same-origin in production. Never ship a server secret in a client
  bundle. `GITHUB_TOKEN` is server-only.

### API

- `ConfigPortfolio` is the only source of runtime settings. Handlers must not
  read environment variables or panic on missing configuration.
- Validate the feedback boundary: UUID, reaction, title, message and language.
  Keep the public error body generic.
- Email is best-effort and runs on a blocking worker. Redis is the source of
  truth for a saved feedback item.
- Rate limit feedback and visit writes by client IP. Trust `X-Forwarded-For`
  only from a local or private proxy, take its last public entry, and never read
  `Forwarded`.
- Never store a client address or raw user agent. Visits are recorded by the
  browser, not by SSR, and keep only a salted hash for 24 hours. The privacy page
  must match what the API stores.
- Bind API and frontend ports to `127.0.0.1` in production; Caddy is the only
  public entry point.

### Protected pages

- `/{en,zh}/private/<name>` opens with `PROTECTED_PIN`, checked by the server
  (`src/common/protectedPages.ts`). One PIN opens every page. This repository and
  the images are public, so a page is committed only as
  `src/assets/protected/<name>.sealed`, encrypted with `PROTECTED_KEY`. Never
  commit its source, its figures, the PIN or the key.
- Without both variables every protected route answers 404. Keep it failing closed.
- Send every file through `protectedFile()` after `hasSession()`, and keep these
  pages out of the sitemap, the machine files and the public links.
- The site puts its own header and footer around the sealed `index.html`, which is
  only content. They use the `extraWide` layout; no other page does.
- The server reads the sealed files from disk (`PROTECTED_DIR`), one at a time, and
  keeps the last four open: production has 256 MB. Split a heavy page into several
  (`habitat-walk-1` to `-7` are the rooms of `habitat`).
- To add or change one, edit its private source, then run
  `PROTECTED_KEY=... node frontend/scripts/seal-page.mjs <name> <folder>`.

## UI rules

The full system lives in [DESIGN.md](DESIGN.md). The short version:

- Inter, system color scheme, semantic tokens, 12px cards, 6px controls, pill
  filters, no card shadows, no second accent. The machine view is the deliberate
  exception: dark only, with a transient green entrance that settles to the
  neutral document.
- Top-level section pages use the shared `PageHeader`: one `h1`, an optional
  18px lead and an optional action row, left aligned to the page content. Project
  pages and articles keep their compact reading variants.
- Text stays readable at 320px and 200% scaling. Long content wraps or
  truncates with a way to the full value.
- Every interactive element has a name, focus ring and keyboard path. Hover is
  an enhancement, never the only way to reach content.
- Stateful icons use Morphicons with Lucide icon data: header theme and table
  sorting. The language link uses the in-repo `中` and `A` IconNodes, showing the
  target language. The machine view control is a static Terminal icon, not a
  stateful morph. Keep `reducedMotion="user"`; do not duplicate the same states
  as static SVGs.
- Motion stays between 150 and 200ms for UI; the library card flip is 620ms. The machine
  view entrance is the one longer sequence, and it is skippable. Honor
  `prefers-reduced-motion`; no auto-rotating text.
- Search the actual page and both themes before changing spacing, typography,
  color or interaction. Follow the review evidence in
  [docs/skills/SKILLS.md](docs/skills/SKILLS.md).

## Machine view

The rules for the machine view, `/agent.md`, `/agent.json`, the CV, robots, the
sitemap, the CSP, the FAQ graph and the root trust pages live in
[docs/agent-readiness.md](docs/agent-readiness.md#rules-for-changes). Read them
before touching any of those, because the pages, the public files and the tests
must change together. Nothing private goes in them: no phone number, street
address, identity number or photo.

## Environment and secrets

| File | Purpose |
| --- | --- |
| Root `.env` | API, Redis, SMTP and email settings |
| `frontend/.env` | Public `API_URL` and server-only `INTERNAL_API_URL`, `GITHUB_TOKEN`, `PROTECTED_PIN`, `PROTECTED_KEY` |

Production secrets live in `/etc/portfolio/env` on the VM, mode `0600`. Never
commit a real secret. `.env.template` files are safe examples.

## Media

Originals live in `frontend/media-src/`. Generated AVIF, WebP and PNG files are
published to `s3.berli.app/portfolio/v1` by `pnpm -C frontend media:sync`; the
build never reads originals. Reference content with `<Media>` or `media()`.
Project captures are the exception: `src/assets/projects/` holds them already
optimized, and the build ships them with the site.
Game capsules are referenced directly from Steam's CDN; do not copy them into
the media source tree.

If a file changes, bump the version in `frontend/src/common/media.ts` and
`frontend/scripts/sync-media.mjs`. Immutable caches keep the old object for a
year; never reuse a key for different bytes.

## Deploy

A push to `main` runs CI, publishes both GHCR images and lets the
`portfolio-update.timer` converge the VM every 10 minutes.

```bash
sudo systemctl start portfolio-update.service
journalctl -u portfolio-update.service -n 50
```

Caddy terminates TLS and routes `/api/*` to the API and all other paths to the
frontend. Full pipeline and rollback: [deploy/README.md](deploy/README.md).

## Conventions

- English and Chinese are native copy, not literal translations.
- No em dashes or en dashes in user-facing strings. Use commas, periods,
  colons or parentheses.
- Prefer native HTML and the platform over a custom rebuild.
- Reuse tokens and reachable components. Do not add an unused UI tree or a
  dependency that no reachable file imports.
- Keep source text selectable. Do not disable selection across content.
- Do not add comments that restate the code; explain a non-obvious decision.
- Keep the public README free of deploy, test and secret operations.
