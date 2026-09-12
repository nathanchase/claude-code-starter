---
name: ship
description: "Take a work item — a freeform task, a GitHub issue (#N or URL), or a Jira ticket (KEY or URL) — all the way to a shipped PR. Resolves the item (text + images + comments), investigates, plans, adversarially vets the plan, sets a /goal, then hands implementation, verification, shipping and the post-PR review loop to /autopilot. Use when the user says implement / build / ship / deliver a task, issue, or ticket."
argument-hint: "[task description | #issue | github-url | JIRA-KEY | jira-url]"
disable-model-invocation: false
allowed-tools: Read Write Edit Grep Glob Bash Task Skill
---

# Ship a work item

The front end. It owns **resolve → branch → investigate → plan → vet → set the
goal**, then calls `/autopilot` for everything after that.

It is deliberately thin. `/autopilot` owns plan-refine, implement, verify-fix,
ship and review-fix, and that is the only place the logic lives. Change the
execution methodology there and every front end inherits it. The alternative —
each front end carrying its own copy — drifts, and the copies lose steps. The one
that usually goes missing is the review loop **after** the PR is open, so work
shipped through that front end quietly gets less review than the same work run
through the engine.

The two failure modes this skill guards against are *coding before the work is
understood* and *coding more than the item asks for*.

> **Set two things before you rely on this.** Your **base branch** (`main`
> below) and your project's **quality-gate commands**. Read the real ones from
> `package.json` scripts or your build config. Git identity is assumed already
> configured.

---

## Step 1 — Resolve the work item

Detect the input type from `$ARGUMENTS` and pull everything before planning:

- **GitHub issue** (`#N`, or `github.com/<owner>/<repo>/issues/N`) →
  `gh issue view <N> --repo <owner>/<repo> --json title,body,labels,comments,state,url`.
  Default repo: `gh repo view --json nameWithOwner -q .nameWithOwner`.
- **Jira ticket** (`ABC-1234`, or `your-site.atlassian.net/browse/ABC-1234`) →
  fetch with the Atlassian MCP `getJiraIssue`; use the `jira-attachments` skill
  to download and **`Read` every image**.
- **Freeform text** → use it directly as the work description.
- **Empty** → bail. Ask what to ship.

**Ingest images either way.** A screenshot may be the desired end state, a bug
repro, or a user-provided example. Read them. Never plan from alt text.

**Check the item carries its intent, and fill the gaps.** The tracker issue is
the intent artifact (see `.claude/plans/README.md`), so it should name the
problem, the proposed outcome, the affected systems, the constraints and the
non-goals. Constraints are the half that usually goes missing: non-goals say what
you will not build, constraints say what the implementation must not do. Write
any answer you find back to the issue, not only into the plan. The plan gets
archived; the issue is what the next person opens.

**Done when:** you can state the goal in one paragraph and list the acceptance
criteria as an explicit checklist. If criteria are missing or ambiguous, derive
them from the evidence and flag the ambiguity before continuing.

## Step 2 — Pre-flight

```bash
git status                                   # if the base branch is dirty, ask to commit first
git checkout main && git pull origin main    # substitute your base branch
git checkout -b <type>/<kebab-slug>          # fix/ feature/ chore/ refactor/
```

## Step 3 — Investigate

Investigate with a subagent so the finding — not the file dump — returns to your
context. Pick model and effort with the routing ladder in
`.claude/rules/working-approach.md`.

- **Straightforward item** → one `investigator` agent, or the built-in `Explore`
  agent for a quick pattern search.
- **Large or cross-cutting item** → a dynamic **Workflow** that fans out
  investigators, and verifies the contract on both sides when the change crosses
  a client/service boundary. Reach for this only when the scope warrants it.

## Step 4 — Write the plan

Write it to `.claude/plans/<issue#>-<kebab-slug>.md`, or
`draft-<kebab-slug>.md` when there is no issue. Read `.claude/plans/README.md`
first: four required sections, the handoff test, and why the file is committed
rather than kept in `~/.claude/`.

Acceptance criteria → the **smallest** set of file changes that satisfies them →
the existing repo patterns each change mirrors → the proof. **YAGNI is the
default**: no new dependencies, no speculative abstractions.

## Step 5 — Vet the plan (adversarial)

Hand the plan to a fresh subagent whose only job is to poke holes — a *lazy
senior developer* walking the YAGNI ladder in `.claude/rules/minimal-code.md`
(necessity → reuse what exists → native/stdlib → an installed dep → one line →
minimal code), stopping each proposed change at the first rung that works. Never
simplify away validation, error handling, security, accessibility, or anything
the item explicitly asks for.

Also run `/plan-analyzer` on the plan file to check every file reference and
assumption against the codebase. Fold both back in.

**Interactive checkpoint (default):** present the vetted plan and get a nod
before implementing. Skip it if the user asked to run hands-off.

## Step 6 — Set the goal

One goal per run, and this skill owns it. `/autopilot` will not set a second one,
because two evaluators disagreeing about when to stop is worse than none.

```
/goal <the item>'s acceptance criteria are all met (each shown satisfied in the transcript), the quality gates pass (their output shown), and a PR is open against <base-branch> linked to the item whose review-fix loop has exited with no Blocker or Major finding — without modifying files outside the plan, or stop after 30 turns
```

A good condition has **one measurable end state**, a **stated check** proving it,
**constraints that must not change**, and a **turn bound**. See
`.claude/rules/working-approach.md` for when a goal is worth setting at all.

**A bail-out beats the goal.** When `/autopilot` hits one of its caps, the run
ends there. Run `/goal clear` so the evaluator does not keep firing.

## Step 7 — Hand off to the engine

```
Skill(skill: 'autopilot', args: '--plan .claude/plans/<file>.md --vetted --ask')
```

- `--plan` — the plan and the branch are already yours, so autopilot skips its
  own Phase 1, including the goal.
- `--vetted` — Step 5 already ran the adversarial pass, so autopilot skips its
  plan-refine loop. Re-running it would waste a subagent and invite a rewrite you
  already rejected.
- `--ask` — autopilot may raise one genuine scope question. It may not ask for a
  progress checkpoint.

Autopilot then runs implement → verify-fix → ship → review-fix → report, and
returns the PR URL and its flow log.

---

## Bail-out conditions

Stop and hand back if: the item does not exist or is empty; delivering it needs
changes in a separate repo the user has not authorized; the only viable path
needs a new external dependency; or the plan cannot survive Step 5. Run
`/goal clear` when you bail.

`/autopilot`'s own bail-out conditions are listed in its SKILL.md and fire
independently. When it bails, this run ends with it.

## When NOT to use this

A one-line fix or an obvious change does not need the pipeline. Make it, then
verify. Reserve `/ship` — and especially the dynamic-Workflow escalation in
Step 3 — for substantial work with a verifiable end state.
