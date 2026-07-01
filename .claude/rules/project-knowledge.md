# Project Knowledge

Durable, repo-specific knowledge the whole team (and Claude) should share — committed, so everyone who clones the repo gets it, loaded every session. Add an entry when a fact would save the next person, or the next session, from rediscovering it. Keep it concise (aim < 200 lines); this is context every session.

## Architecture & Decisions
<!-- - **What & why** — the decision and the reason behind it, so it isn't re-litigated later. -->

## Conventions & Patterns
<!-- - Non-obvious "this is how we do X here" rules not already covered by AGENTS.md. -->

## Gotchas & Pitfalls
<!-- - Things that broke or surprised us, and how to avoid them next time. -->

## Promoting learnings

Claude's built-in **auto memory** (on by default, stored at `~/.claude/projects/<project>/memory/`) accumulates learnings automatically as you work — but it is **machine-local**: it never reaches your teammates. When something it captured is durable and team-worthy, **promote it into this file** so the whole team benefits. Keep private, per-project preferences in a gitignored `CLAUDE.local.md`, not here.
