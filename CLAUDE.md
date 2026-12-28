@AGENTS.md

## Claude Code

- A merge to `main` reaches production in about 10 minutes without another
  approval, so open a PR and leave the merge to Ever unless they ask for it.
- Check a visible change in the running site with the `verify` skill. The type
  check and the build do not catch a broken layout.
- In cloud sessions a Stop hook runs `scripts/check.sh`. If a check is wrong or
  needs something you cannot reach, say so instead of working around it.
