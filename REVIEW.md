# Review instructions

Failure in this repo means publishing something private (a phone number, address,
identity number, visitor IP, raw user agent or secret), losing a feedback message,
or breaking the live site, because a merge to `main` deploys on its own. Those are
always Important.

- A claim about behavior needs a file and a line as evidence.
- If a bug is part of a pattern, say so, so every case gets fixed.
- When stored visitor data changes, check that the privacy page still matches it.
- When content or routes change, check both languages, `/agent.md`, `/agent.json`,
  `/llms.txt` and the sitemap.
- When a file in `media-src/` changes, check that the media version was bumped.
- Skip lockfiles, `leptos/`, generated code and anything CI already checks.
- Style and naming are a Nit. Report five of those at most.
