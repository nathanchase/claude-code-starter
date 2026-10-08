---
name: autopilot
description: "The execution engine: plan-refine, implement, verify-fix, ship, review-fix. Autonomous by default; --ask lets it raise a genuine scope question, --plan/--vetted adopt a caller's plan, --through verify stops before shipping. Accepts any work type (bug, feature, chore, refactor). Called directly, or by a front end: /ship, /build-feature."
argument-hint: "[description | #issue | github-url] [--plan <path>] [--vetted] [--ask] [--through verify]"
disable-model-invocation: false
allowed-tools: Read Write Edit Grep Glob Bash Task Skill
---

# Autopilot

Fully autonomous workflow: classify → investigate → plan-refine loop → implement → verify-fix loop → ship → review-fix loop → report.

This is the **shared execution engine**. A front end like `/ship` owns the front
half of its workflow and hands the plan here rather than carrying its own copy.
Only stop for the bail-out conditions listed at the end.

> **Set two things before you rely on this.** Your **base branch** (`main`
> below) and your project's **quality-gate commands** (typecheck / lint / test).
> Read the real ones from `package.json` scripts or your build config. Git
> identity is assumed already configured.

## Invocation

```
/autopilot <description | #issue | github-url> [--plan <path>] [--vetted] [--ask] [--through verify]
```

| Flag | Default | What it does |
|---|---|---|
| `--plan <path>` | none | Adopt a plan file and the branch you are on. **Skips Phase 1**, including the `/goal` the caller already set. |
| `--vetted` | off | That plan already survived adversarial vetting. **Also skips Phase 2.** |
| `--ask` | off | Allowed to raise one clarifying question mid-run. See Interaction. |
| `--through verify` | `report` | Stop after Phase 4. The caller owns ship, gate and review. |

A scheduled or unattended run passes none of these.

Two front ends call it, and the difference is which phases they have already
done:

- **`/ship`** passes `--plan --vetted --ask`. Its plan already survived an
  adversarial pass, and it wants the PR shipped and review-fixed here.
- **`/build-feature`** passes `--plan --ask --through verify`. Its plan holds
  investigation findings and an empty Implementation Plan, so the plan-refine
  loop still runs; and it owns shipping, because its hard gate must hold every
  expected PR before any of them is reviewed.

## Interaction

**Default: no interactive checkpoints.** Autonomous loops replace user gates. An
unattended session has nobody to ask, so a question there is a bail.

**With `--ask`:** ask the user when, and only when, proceeding would mean
guessing a genuine product, scope or trade-off decision the codebase cannot
answer.

- **Answerable by the codebase** → go read the code. Do not ask.
- **A genuine product, scope or trade-off decision** → ask.
- One question at a time. Each carries your recommended answer and the
  reasoning, via `AskUserQuestion`, recommendation first and labeled
  `(Recommended)`.

Never ask to confirm progress, to choose between two things you could just test,
or to approve a phase transition. Those are the checkpoints this skill exists to
remove. Without `--ask`, hitting a real scope question is a **bail**, not a
guess.

**In an unattended run, never call `AskUserQuestion` at all.** No `--ask` means
no question, ever. A question there hangs the run instead of failing it. A
wrapper skill that dispatches this one should also set
`disallowed-tools: AskUserQuestion` on itself: that setting is turn-scoped, so it
covers the autopilot it dispatches. **Do not set it on this skill.** A person
also runs `/autopilot` interactively, and there the escape hatch is correct.

## Entry point detection

Detect the entry point from `$ARGUMENTS`:

1. **Issue reference `#number`** → fetch it:
   ```bash
   gh issue view <number> --json title,body,labels --jq '{title, body, labels: [.labels[].name]}'
   ```
   Use the title + body as the work description. Store `ISSUE_NUMBER`. If it does
   not exist, bail.
2. **A tracker URL** → extract the number, then handle as #1.
3. **Description text** → use it directly. `ISSUE_NUMBER = null`.
4. **Empty** → bail. Ask what to build or fix.

When an issue is provided, the PR body (Phase 5b) and the report (Phase 7)
reference it, and the issue gets a comment linking the PR after creation.

**`--plan <path>` overrides all of the above.** The caller has already resolved
the work, branched, investigated, planned and vetted. Read the plan file and take
everything from it:

- `ISSUE_NUMBER` — from the plan's `## Issue` section, or `null` if it says N/A.
  This is a **GitHub issue number**. A tracker item from anywhere else lives in
  the plan's `## Tracker` line instead, and the front end owns linking back to it.
- Category — from the plan's `## Category` section. Phase 5a takes the
  conventional commit type from it, since Phase 1a did not run.
- `BRANCH_NAME` — the branch you are already on. Do **not** checkout or branch.
  If you are on the base branch, bail: the caller was supposed to branch.

`## Issue` and `## Category` come from `references/plan-template.md`. A front end
that writes a plan by hand must use that template, not just the four sections
`.claude/plans/README.md` requires — those four are the *minimum*, and autopilot
reads two more. If either section is missing, bail rather than guessing.

Then skip Phase 1. Whether you also skip Phase 2 depends on `--vetted`.

## Subagent budget and plan file

Track total Task subagent launches. **Maximum: 25.** If exceeded, bail with a
summary of the work completed.

**Plan file:** `.claude/plans/<issue#>-<kebab-slug>.md`, or
`.claude/plans/draft-<kebab-slug>.md` when there is no issue. Read
`.claude/plans/README.md` for the naming rule, the four required sections, and
the handoff test. The file is committed with the work.

---

## Phase 1: Classification, pre-flight, investigation

**Skip this whole phase when `--plan` is set.** The caller did it.

### 1a. Classify

Classify the work into exactly one category:

| Category | Signals |
|---|---|
| **Bug Fix** | "fix", "bug", "error", "crash", "broken", stack traces, label: `bug` |
| **Feature** | "add", "build", "create", "implement", "new", label: `enhancement`/`feature` |
| **Chore** | "update", "upgrade", "refactor", "clean up", "rename", "migrate", label: `chore` |
| **Question** | "how", "why", "what", "explain", ends with `?` |

When an issue is provided, **labels beat text signals**. An issue labeled `bug`
is a Bug Fix even if the title says "add error handling".

If the category is ambiguous, `--ask` decides what happens. **With `--ask`**, use
`AskUserQuestion` to clarify; this is the only user interaction Phase 1 allows.
**Without `--ask`**, bail. An unattended run has nobody to answer, so a question
there hangs the run instead of failing it — see Interaction above.

**If classified as Question:** spawn the `investigator` agent with the **research
question** lens, present its findings, and stop. No further phases.

### 1b. Pre-flight

```bash
git status
# If the base branch has uncommitted changes, ask the user to commit first.
git checkout main && git pull origin main     # substitute your base branch
git checkout -b <type>/<kebab-slug>
```

**Branch naming:** derive the slug from the issue title or the description. Use
the classification as the prefix: `fix/`, `feature/`, `chore/`, `refactor/`.

**Branch detection:**
- Already on a non-base feature branch → use it as-is, skip the checkout.
- On the base branch → create a new branch.
- On a protected branch that is not your base branch → warn and bail.

Store `BRANCH_NAME`.

### 1c. Investigation (parallel agents)

All investigation goes through the `investigator` agent. **Name the lens in the
Task prompt.** Launch agents in parallel (one message, multiple tool calls).
Spawning several with different lenses is fine — add a **cross-repo trace** lens
when the work crosses a client/service boundary.

When an issue is provided, include the full issue body in the agent prompt.

| Category | Primary | Secondary |
|---|---|---|
| Bug Fix | `investigator` — "Use the **bug root cause** lens: …" | `Explore` for the stacktrace files |
| Feature | `investigator` — "Use the **feature approach** lens: …" | `Explore` for related patterns |
| Chore | `investigator` — "Use the **chore scope & risk** lens: …" | `Explore` for affected files |

Pick each agent's model and effort with the routing ladder in
`.claude/rules/working-approach.md`. Print one status line when they return:
`Investigation complete. Category: [type]. [Issue: #N.] Proceeding to planning.`

### 1d. Set the goal

**Only when `--plan` is absent.** With `--plan`, a front end owns this run and
has already set one. A second goal means two evaluators disagreeing about when to
stop.

```
/goal <the work> is implemented, the quality gates pass, and a PR is open against <base-branch> [closing #<ISSUE_NUMBER>] whose review-fix loop has exited with no Blocker or Major finding — without touching files outside the plan, or stop after 30 turns
```

If `/goal` is unavailable (it needs Claude Code v2.1.139+), write the condition
into the run and hold yourself to it. Do not stall trying to set one.

**A bail-out beats the goal.** Every cap in this skill — 5 plan-refine
iterations, 3 verify-fix, 5 review-fix, the 25-subagent budget, the same test
failing twice — exists because grinding is the wrong answer there. When one
fires, report and stop. Never let the goal evaluator carry the run past it.

---

## Phase 2: Plan-refine loop

**Skip this whole phase when `--vetted` is set.** That plan already survived an
adversarial pass; re-running `plan-analyzer` wastes a subagent and invites a
rewrite the caller already rejected.

With `--plan` but no `--vetted`, run this loop against the file the caller handed
you. Use it when a front end has investigated but not yet planned: the file
arrives with investigation findings and an empty Implementation Plan section for
you to fill in. `/build-feature` is exactly that caller, so this is a supported
path, not a fallback.

**Maximum iterations: 5.**

Per iteration:

1. **Write or update the plan file** using `references/plan-template.md`. The
   plan MUST be self-contained: an implementation subagent reads only this file.
   **Update in place. Never replace.** A caller may have parked state in there
   that the template does not list, and deleting it breaks a check downstream —
   see that file's "Sections a caller added".
2. **Run `plan-analyzer`** on it:
   ```
   Skill(skill: 'plan-analyzer', args: '<plan-file-path>')
   ```
   It checks every file reference, assumption and risk against the actual code
   and ends in a verdict.
3. **Interpret the verdict** semantically, not by regex:
   - **Ready to implement** + 0 HIGH issues → Phase 3.
   - **Needs revisions** → apply the changes, continue the loop.
   - **Needs rethinking** → **bail**.

Escalation: iterations 1 to 3 address HIGH and MEDIUM. Iterations 4 and 5
address HIGH only. After iteration 3 with the same issues recurring, change the
approach rather than tweaking it.

**If 5 iterations are exhausted:** bail. Present the latest plan and the
remaining concerns.

---

## Phase 3: Implementation

**Offload to a fresh-context subagent** so earlier phases cannot compact away
under it.

```
Task(
  subagent_type: 'general-purpose',
  prompt: 'Implement the plan at <plan-file-path>.
    Read the plan file first, then implement each step.
    Follow the project conventions in CLAUDE.md and AGENTS.md, and the
    code-minimalism rules in .claude/rules/minimal-code.md — read that file
    first; subagents do not inherit rules.
    Do not commit — leave all changes unstaged.
    Return a summary of every file created or modified and what was done.'
)
```

After it returns:
- Check `git diff --stat` against the plan's expected file list.
- If files are missing, fill the gaps directly.

---

## Phase 4: Verify-fix loop

**Maximum iterations: 3.**

Per iteration:

1. **Run the quality gates** — typecheck, lint, tests. Surface the output; the
   goal evaluator reads it. If your project has a `verify-app`-style agent, spawn
   it here instead.
2. **Run `/code-review`** on the diff, at the effort `.claude/REVIEW.md` sets for
   this diff's size:
   ```
   Skill(skill: 'code-review', args: '<effort from .claude/REVIEW.md>')
   ```
3. **Interpret:**
   - Gates pass + 0 Blocker/Major findings → Phase 5.
   - Issues found → fix them, continue the loop.
   - Same test failing 2 consecutive iterations → **bail**.

Known pre-existing failures are listed in
`.claude/rules/project-knowledge.md`. Do not block on those.

**If 3 iterations are exhausted:** bail with the remaining issues.

**`--through verify` stops here.** Return to the caller: the files changed, the
gate results, and any finding you chose not to fix. Do not commit, push, or open
a PR.

---

## Phase 5: Ship

### 5a. Commit and push

Stage specific files (never `git add -A`), commit with a conventional message,
and push. Exact heredoc in `references/ship-templates.md`.

- Use the conventional commit type from the Phase 1a classification.
- If `ISSUE_NUMBER` is set, the commit body includes `Closes #<ISSUE_NUMBER>`.
- For a large changeset with several logical concerns, split into focused
  commits: apply `/focused-committer`'s grouping logic inline, without the user
  interaction. Only the final commit carries the `Closes #N` line.

### 5b. Create the PR

`gh pr create --base main` (substitute your base branch), using the title and
body template in `references/ship-templates.md`.

Capture `PR_NUMBER` and `PR_URL`.

### 5c. Comment on the issue

Only if `ISSUE_NUMBER` is set, and only for a GitHub issue number:

```bash
gh issue comment "$ISSUE_NUMBER" --body "Implementation PR created: #$PR_NUMBER"
```

`gh issue comment` takes a number. A key from another tracker (`ABC-1234`) fails
here, and `Closes #ABC-1234` in the commit body closes nothing. When the plan's
`## Tracker` line names a non-GitHub item, skip this step and say so in the
report — the front end that resolved that item owns the link-back.

---

## Phase 6: Review-fix loop

**Maximum iterations: 5.** This loop is the reason the engine is shared. A front
end that ships its own PR and stops gives that work less review than the same
work run through here.

### Pass 1: external review threads

**A PR opened sixty seconds ago usually has no threads yet.** CI has not posted,
no human has looked. That is expected, not a pass: iteration 1 is mostly Pass 2
re-reviewing the committed diff at the effort its real size earns. External
threads land later, so re-invoke `/autopilot --plan <path> --vetted` on the same
branch once CI and reviewers have weighed in, and the loop picks them up then.
`/address-pr-comments` does the same job on its own.

Fetch unresolved threads — exact `gh api graphql` commands in
`references/pr-review-plumbing.md`. Filter to `isResolved: false`. For each:

- Read the referenced file at the given path and line.
- **Required changes** → implement the fix.
- **Suggestions** → implement the fix.
- **Questions from humans** (author login does NOT end with `[bot]`) → reply
  explaining the approach, leave the thread **unresolved**.
- **Comments from bots** (login ends with `[bot]`) → fix or reply, then mark for
  **auto-resolve**.

### Pass 2: automated self-review

Read `.claude/REVIEW.md` on the first iteration. It sets the passes, the severity
levels, the effort for this diff's size, and the standing exclusions. Do not pick
an effort level by feel, and do not report anything on the exclusion list.

```
Skill(skill: 'code-review', args: '<effort from .claude/REVIEW.md> <PR_NUMBER>')
```

Act only on findings in files actually modified: `git diff main...HEAD --name-only`.

### After both passes

Triage by the severity levels in `.claude/REVIEW.md`. Fix Blocker and Major. File
Minor as an issue rather than growing the diff. Then:

- **Tactical fixes** (null checks, style, error messages, small refactors) →
  implement directly.
- **Significant changes** (test coverage patterns, architectural concerns) →
  write a mini-plan in the session scratchpad (never in `.claude/plans/` — it is
  scratch, and it would land in the PR diff), run a condensed plan-refine loop
  (max 2 iterations), then implement via a Task subagent. Tell that subagent to
  read and follow `.claude/rules/minimal-code.md`; subagents do not inherit
  rules.

After ALL fixes are applied, commit (`fix: address review findings`), push, then
resolve the actionable threads.

### Exit conditions

- 0 unresolved actionable threads (questions with replies excluded) + 0 Blocker +
  0 Major → Phase 7.
- 5 iterations exhausted, or the subagent budget exceeded → **bail**.

Three iterations that each still find a Blocker or Major is the signal to stop
and hand back, not to keep grinding toward the cap. The cap is the hard stop;
this is the judgement call before it.

---

## Phase 7: Report

Refine the PR title and body to reflect the final state, including the review-fix
changes. Template in `references/ship-templates.md`.

Then print the flow log — template in `references/flow-log-template.md`.

---

## Bail-out protocol

When bailing for any reason, present:

1. What was accomplished, phase by phase.
2. What failed and why.
3. The options: fix manually, change approach, abort.
4. Every artifact produced: plan file path, branch, commits, PR if one exists.
5. The flow log up to the bail point.

## Bail-out conditions (complete list)

- Empty arguments — no work description.
- On a protected branch at start, or on the base branch with `--plan` set (the
  caller failed to branch).
- A genuine scope question with no `--ask`. Bail, never guess.
- 5 plan-refine iterations exhausted.
- A "Needs rethinking" verdict from `plan-analyzer`.
- 3 verify-fix iterations exhausted.
- The same test failing twice consecutively.
- 5 review-fix iterations exhausted.
- Subagent budget (25) exceeded.

## Scope and limits

- Works for bugs, features, chores and refactors. Any implementation work.
- **One repo.** If the work needs changes in another repo, note them in the plan
  and the PR body, but do not implement them.
- **Session interruption:** re-invoke `/autopilot #<issue>` or
  `/autopilot <description>` on the existing branch to restart from
  investigation, or `--plan <path>` to resume from the vetted plan.
- Does NOT resolve tracker items, ingest issue images, or move a project board —
  a front end like `/ship` owns those.
- Does NOT use interactive skills (`/focused-committer`). It implements their
  logic directly.
