---
name: verify
description: Check a change to the portfolio by running the real site and API with test data. Use after changing anything a visitor or the API can see, before committing.
---

# Verify a change

Done means you used the part that changed, tried something that should fail, and
can show the output or a screenshot of both. Everything below uses test data and
works from a fresh clone without a screen. Leave any `.env` file closed.

## Start it

Run from the repository root. The SMTP host points nowhere on purpose, so a
feedback test never sends a real email.

```bash
redis-server --port 6399 --save '' --daemonize yes

(cd api && cargo build)
# From api/, because it loads its templates and patterns from src/assets
(cd api && PRODUCTION=false API_VERSION=test API_SERVER_URL=127.0.0.1:3012 \
  EMAIL=test@example.com LOGO=x REDIS_URL=redis://127.0.0.1:6399/ REDIS_PASSWORD= \
  SMTP_HOST=127.0.0.1 SMTP_PORT=9 SMTP_USERNAME=test@example.com SMTP_PASSWORD=x \
  RUST_LOG=api=info exec target/debug/api) >/tmp/verify-api.log 2>&1 &
echo $! >/tmp/verify-api.pid

API_URL=/api INTERNAL_API_URL=http://127.0.0.1:3012 scripts/check.sh all
PORT=4399 HOST=127.0.0.1 INTERNAL_API_URL=http://127.0.0.1:3012 \
  node frontend/dist/server/entry.mjs >/tmp/verify-web.log 2>&1 &
echo $! >/tmp/verify-web.pid
```

The built site does not proxy `/api` (Caddy does that in production), so test the
API on port 3012 directly. To test a form or a visit from the browser, use
`pnpm -C frontend dev` with the API on port 3002, where Vite proxies it.

## Use it

- **Site:** open the changed page with Playwright in `/en` and `/zh`, at 1440 and
  320 wide, light and dark, and look at the screenshots. Check that
  `document.documentElement.scrollWidth` is not wider than the window. Pictures
  come from `s3.berli.app`, so they are missing without access to that host.
- **API:** `curl -i http://127.0.0.1:3012/`, then the route that changed.
- **Public files:** when content changed, read `/agent.md`, `/agent.json`,
  `/cv.json` and `/llms.txt` on port 4399 and look for anything private.
- **Something that should fail:** an unknown page answers 404, and an invalid
  feedback body answers 4xx with a generic message. Pick the failure closest to
  the change.
- **Tests for the area:** `PORT=4399 pnpm -C frontend exec playwright test
  e2e/<file>.spec.ts --trace off` uses the site that is already running.
  In a cloud session add `CHROMIUM_PATH=/opt/pw-browsers/chromium`, because the
  browser this Playwright version pins is not installed there.

## Stop it

```bash
kill "$(cat /tmp/verify-api.pid)" "$(cat /tmp/verify-web.pid)"
redis-cli -p 6399 shutdown nosave
```
