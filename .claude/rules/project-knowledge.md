# Project Knowledge

Durable, repo-specific knowledge the whole team (and Claude) should share — committed, so everyone who clones the repo gets it, loaded every session. Add an entry when a fact would save the next person, or the next session, from rediscovering it.

**This file is an index, not a library.** It loads in full on every turn, so it stays short (aim under 200 lines). Anything longer than a few lines belongs in a `kb-*` skill with a one-line pointer here. See *Where the knowledge lives* below.

## Architecture & Decisions
<!-- - **What & why** — the decision and the reason behind it, so it isn't re-litigated later. -->

## Conventions & Patterns
<!-- - Non-obvious "this is how we do X here" rules not already covered by AGENTS.md. -->

- **`.claude/REVIEW.md` is the review policy** — passes, severity levels (Blocker / Major / Minor / Note), the effort level a diff of that size gets, and the standing exclusions. Read it before any `/code-review`; never pick an effort level by feel.
- **`.claude/plans/<issue#>-<slug>.md` is the plan artifact**, committed with the work and moved to `archive/` on merge. Four required sections and the handoff test are in `.claude/plans/README.md`. Review-fix scratch plans go in the session scratchpad, never here.
- **The tracker issue is the intent artifact; the plan file is the spec and plan.** The issue carries problem, proposed outcome, affected systems, constraints and non-goals. There is no separate `intent.md`: the board, the `Closes #N` chain and every automation key on the issue number. Every constraint the issue names lands in the plan verbatim, and answers found while planning go back to the issue.

## Gotchas & Pitfalls
<!-- - Things that broke or surprised us, and how to avoid them next time. -->

### Known pre-existing quality-gate failures
<!-- The standing exceptions to "every PR leaves the codebase error-free". Fix them
     opportunistically when touching those files; don't let one block an unrelated
     PR. `.claude/REVIEW.md` excludes them from review findings. Delete entries
     once fixed, and keep the list honest — a stale entry hides a real regression. -->

- None currently.

### Claude Code itself

Three traps that are not inferable from the config files, and that nothing warns you about:

- **Project skills are discovered exactly one level deep: `.claude/skills/<name>/SKILL.md`.** A `SKILL.md` one directory deeper never enters the model's skill listing, so Claude can never reach for it, and nothing reports the miss — `claude plugin validate` passes on a nested tree. Keep every skill's `name:` equal to its folder name, keep the tree flat, and use a `<parent>-<leaf>` name (`testing-unit-tests`) instead of a folder. Colons in a `name:` do not work either.
- **Path-scoped rules fire on `Read` and nothing else.** A `.claude/rules/*.md` with a `paths:` frontmatter list reaches the model only when a matching file is opened with the `Read` tool. Opening it with `cat` or `sed` does not trigger it; neither do `Write` and `Edit` ([anthropics/claude-code#23478](https://github.com/anthropics/claude-code/issues/23478), closed as not planned). That matters because auto permission mode tells the agent to read files with `cat`, `head` and `sed`, so the rule is silently absent exactly when you were counting on it. Use `paths:` for a nudge you can afford to lose, and a `kb-*` skill for anything that must actually arrive.
- **A new skill appears in the listing immediately; a new or edited rule does not.** Rules are indexed at session launch. A probe rule that "does not fire" may just be younger than the session.

## Where the knowledge lives

Each `kb-*` skill holds one subject in full, and this file carries a one-line pointer to it. The split exists because this file loads on every turn and a reference document does not need to.

The `kb-` prefix marks skills that hold durable repo knowledge, as opposed to the workflow and implementation skills alongside them. They are reference material, not commands, so they set both invocation keys, pointing in opposite directions on purpose:

```yaml
disable-model-invocation: false   # Claude MUST be able to reach these unprompted
user-invocable: false             # they are not commands, so keep them out of the slash list
```

That pairing is the whole point. A trap you have to know about to ask for is a trap that already bit you, so Claude must be able to load one without being told. But nobody types `/kb-caching` to make something happen, so listing them as slash commands is noise.

When you add one:

1. Name the folder `kb-<subject>` and set `name:` to match it exactly.
2. Write the description as *what it covers*, then *the concrete triggers that should make you load it*. The triggers are the useful half — an agent that does not know the skill exists still has to recognise its own situation in that sentence.
3. Set both keys as above. Do **not** set `paths:` — half the triggers for durable knowledge are not file-shaped at all, and a `paths:` filter would hide the skill exactly when it is needed.
4. Add a row to the table below.

A router skill is the same shape pointed at a directory: a short body saying which file in `.claude/context/` answers which question, with the reference files left where they are. That is the fix for a large reference directory nothing ever loads, and an unreachable doc is a doc nobody corrects.

| Skill | Load it before |
|---|---|
<!-- | `kb-<subject>` | <the concrete trigger> | -->

## Promoting learnings

Claude's built-in **auto memory** (stored at `~/.claude/projects/<project>/memory/`) accumulates learnings automatically as you work — but it is **machine-local**: it never reaches your teammates. When something it captured is durable and team-worthy, promote it so the whole team benefits: **a one-line pointer here, and the detail in the matching `kb-*` skill** (or a new one, if no skill owns the subject). A learning that is genuinely one line long can just live here. Keep private, per-machine preferences in a gitignored `CLAUDE.local.md`, not here.
