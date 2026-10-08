---
name: build-feature
description: "End-to-end feature builder: capture intent (interactive) → generate tasks → autonomous investigation, planning, implementation, verification and shipping. Hard gate on every expected PR. Use for a feature large enough to need a task list, not a single change."
argument-hint: "[feature description | #issue-number]"
disable-model-invocation: true
allowed-tools: Read Write Edit Grep Glob Bash Task Skill AskUserQuestion
---

# Build Feature - idea to shipped PR

End-to-end workflow: capture intent (interactive) → task generation →
investigation → plan/implement/verify via `/autopilot` → ship → review-fix →
report.

**Interactive where it matters, autonomous everywhere else.** Capturing the
intent (Phase 1) is a real conversation. After that the run is autonomous, but it
may come back with a genuine product or scope question the intent did not settle.
Never with a checkpoint, a progress confirmation, or a request to approve a phase.

> **Engine:** planning, implementation and verification are `/autopilot`'s,
> invoked in Phase 4. What stays here is what autopilot does not do: capturing
> the intent, the task list, the optional second repo, and the hard PR gate.

> **Set these before you rely on it.** Your base branch (`main` below), your
> quality-gate commands, and whether Phase 5 applies at all. Git identity is
> assumed already configured.

## Reference files

| File | Contents |
|---|---|
| `references/templates.md` | Plan-file skeleton (Phase 3), issue comment and flow log (Phase 8) |
| `../autopilot/references/ship-templates.md` | Commit and PR command shapes (Phase 6) |
| `../autopilot/references/pr-review-plumbing.md` | Review-thread fetch and resolve (Phase 7) |

The last two are **autopilot's**, read directly rather than copied. A duplicated
copy of review plumbing drifts from the original, and then one of them is wrong.

## Entry point detection

Detect from `$ARGUMENTS`:

1. **Issue `#number`** → `gh issue view <number> --json body,labels --jq '{body: .body, labels: [.labels[].name]}'`
   - Body already has a `## Tasks` section → **Phase 1a and 1c, then Phase 3**
   - Body has the intent sections but no tasks → **Phase 1a and 1c, then Phase 2**
   - Issue does not exist, or has no Problem and no Proposed outcome → bail
2. **Description text**, or nothing → start at **Phase 1**

**Both issue paths still run 1a and 1c**, and skip only 1b. The intent already
exists, but the branch and the goal do not: 1a creates `FEATURE_BRANCH` and 1c
sets the `/goal`. Skipping them leaves you on the base branch, and `/autopilot`
bails on `--plan` from the base branch by design. `ISSUE_NUMBER` comes from the
argument rather than from `gh issue create`.

## Subagent budget

Track total Task subagent launches. **Maximum: 30.** If exceeded, bail with a
summary of the work completed.

Autopilot runs its own budget of 25 inside Phase 4. Count the whole autopilot
call as **one** launch here rather than adding its subagents to this total.
Double-counting them bails this skill halfway through a run autopilot is still
managing fine.

## Plan file and PR tracking

**Plan file:** `.claude/plans/<issue#>-<kebab-slug>.md`. Read
`.claude/plans/README.md` for naming and the four required sections, and
`../autopilot/references/plan-template.md` for the `## Issue` and `## Category`
sections autopilot reads.

It serves two purposes: the implementation plan, which `/autopilot` fills in
during Phase 4, and the PR tracking checklist, appended in Phase 3.

The checklist lives in the file so it survives subagent context boundaries.
**Read it back after each subagent returns.**

---

## Phase 1: Capture the intent (interactive)

This is the **only** interactive phase.

### 1a. Pre-flight

```bash
git status                                   # uncommitted changes on the base branch → ask to commit first
git checkout main && git pull origin main    # substitute your base branch
git checkout -b feature/<kebab-slug>
```

Already on a feature branch → use it. On the base branch → create one. On a
protected branch that is not your base → warn and bail.

Store `FEATURE_BRANCH`.

### 1b. Capture the intent

**The issue is the intent artifact.** Not a warm-up for a document elsewhere: the
board, the `Closes #N` chain and every automation key on the issue number, so a
separate intent file would just duplicate it and then drift from it.

**Ask 2-4 clarifying questions first**, via `AskUserQuestion`. Each needs
`header`, `question`, `multiSelect` and 2-4 options with a label and a
description. Adapt them to the feature; do not ask boilerplate. Probe in the
order the sections come in, because that is what you are filling:

- **Problem** - what is happening today that should not be, and to whom?
- **Proposed outcome** - what is true once this ships?
- **Affected users and systems** - which users, and which systems does it touch?
  This answer decides whether Phase 5 runs, so do not skip it.
- **Constraints** - what must the implementation not do?
- **Non-goals** - what is explicitly out of scope for v1?
- **Edge cases** - empty states, errors, permissions, offline.

**Then write the issue body**, in this order. Explicit enough that someone with
no memory of the conversation could act on it:

1. **Problem** - what is wrong now, for whom, in 2-4 sentences. Concrete, with
   numbers where you have them. Not "the page could be better".
2. **Proposed outcome** - what is true once this ships, as an observable end
   state, not a list of work.
3. **Affected users and systems** - which users this reaches, and every system it
   touches. Say "no second repo required" explicitly when that is the answer,
   because Phase 3 checks it.
4. **Constraints** - what the implementation **must not** do. One line each, and
   each has to be something an implementation could actually violate. This is the
   section that earns its keep: constraints are the thing an agent breaks. Draw
   from `.claude/rules/`, your `kb-*` skills, and the interview. Real examples:
   "no new runtime dependency", "must not change the public URL shape".
5. **Non-goals** - what this will not include. Different from constraints:
   non-goals are work you are not doing; constraints are limits on the work you
   are doing.
6. **Open questions** - anything unresolved, each with the assumption the run
   will proceed on. **Do not drive this to empty by inventing answers.** An
   honest "open: whether guests can see this; proceeding as logged-in only" is
   worth more than a confident wrong requirement, and `/autopilot --ask` can come
   back to the user mid-run if implementation forces the issue.
7. **Success metrics**, only when measurable. Drop the section if the honest
   answer is "we would not measure this".

**No user stories, and no numbered functional requirements.** The problem
statement carries what a user story would say, and requirements are the plan
file's four sections. Both get re-derived a phase later anyway.

Then: `gh issue create --title "<feature name>" --body "<intent>"`. Capture
`ISSUE_NUMBER`.

Every constraint the issue names has to land in the plan file's Risks and
constraints section, verbatim. A constraint that stops at the issue is one the
implementation subagent never reads.

### 1c. Set the goal

The intent is captured and the issue number exists, so the end state is nameable.
This is the longest-running skill here, which makes it the one most likely to be
called done early - the hard gate in Phase 6 is the usual casualty.

```
/goal issue #<ISSUE_NUMBER>'s proposed outcome is implemented, the quality gates pass (their output shown), and every PR on the plan file's PR Tracking Checklist is verifiably open and has cleared the Phase 7 review loop with no Blocker or Major finding — without touching files outside the plan, or stop after 50 turns
```

Name a second PR in the condition **only if `SECOND_REPO` is true**, which Phase 3
decides. Until then the condition covers one PR; update it once Phase 3 returns.

**A bail-out beats the goal.** If any bail-out condition fires, report and stop.
Never let the goal evaluator push past a bail that exists for a reason.

**Announce the transition:** print `Intent captured: issue #<N> — going
autonomous. I will come back only for a real scope question or a bail-out.`

**From here the interaction rule is `/autopilot`'s `--ask` rule**, and it binds
this skill too:

- **Answerable by the codebase** → go read the code. Do not ask.
- **A genuine product, scope or trade-off decision the intent did not settle** → ask.
- One question at a time, each carrying your recommended answer, via
  `AskUserQuestion`, recommendation first and labeled `(Recommended)`.

Never ask to confirm progress, to choose between two things you could just test,
or to approve a phase transition.

## Phase 2: Task generation (autonomous)

Generate parent tasks and sub-tasks **in one pass**. No interactive pause between
them.

1. **Read the issue** - `gh issue view $ISSUE_NUMBER --json body --jq .body`.
   Extract the proposed outcome, affected systems, constraints and open
   questions.
2. **Assess the current state** - explore for existing infrastructure, patterns
   and conventions. Identify what can be reused and what must be modified. Ground
   every task in what actually exists.
3. **Generate about 5 parent tasks** - high-level units covering the full
   implementation (data layer, UI, integration, tests, polish). Adjust the count
   to the feature size.
4. **Break each into sub-tasks** - small, actionable steps. Cover the edge cases
   and constraints the intent named, and the tests.
5. **List the relevant files** - every file to create or modify, each with a
   one-line purpose. Include test files.

Rules: one concern per sub-task, so each could be its own focused commit. Ordered
so the list completes top to bottom, with any dependency between parents noted.
Prefer breakdowns where each parent task leaves the app working.

Output format, appended to the issue body after a `---` separator:

```markdown
## Relevant Files

- `src/components/FeatureCard.tsx` — New component for X
- `src/hooks/useFeature.ts` — Data fetching and state for X
- `src/hooks/useFeature.test.ts` — Unit tests for the hook

## Tasks

- [ ] 1.0 Parent task title
  - [ ] 1.1 Sub-task
  - [ ] 1.2 Sub-task
- [ ] 2.0 Parent task title
  - [ ] 2.1 Sub-task
```

Then `gh issue edit $ISSUE_NUMBER --body "<current body + appended sections>"`.

## Phase 3: Investigation (autonomous)

Launch `investigator` agents **in parallel** (one message, multiple tool calls).
Name the lens in each prompt. Pick model and effort with the ladder in
`.claude/rules/working-approach.md`.

**Feature approach lens** - plan the feature in issue `#N`, find 2-3
structurally similar existing features, and design an approach mirroring their
patterns. Note what must be reused.

**Cross-repo trace lens** - only if your project has a second repo. Ask whether
the feature needs changes there, confirm the contract on both sides, and require
an explicit "no changes required" when that is the answer.

### Decide `SECOND_REPO`

From the cross-repo trace: changes needed → `SECOND_REPO = true`; "no changes
required" → `false`. Single-repo projects: always `false`, and Phase 5 never runs.

### Initialize the plan file

Write it using `references/templates.md`: investigation findings, the PR tracking
checklist, and an **empty** Implementation Plan section for autopilot to fill.
Then print the expected-PRs checklist.

## Phase 4: Plan, implement, verify - delegated to `/autopilot`

```
Skill(skill: 'autopilot', args: '--plan <plan-file-path> --ask --through verify')
```

| Flag | Why |
|---|---|
| `--plan` | Adopt the plan file Phase 3 wrote and the branch Phase 1a created. Autopilot skips its own classification, branching and investigation. |
| *no* `--vetted` | The plan holds findings and an empty Implementation Plan, so autopilot's plan-refine loop fills it in and vets it. |
| `--ask` | Implementation can still turn up a scope question the intent did not settle. It comes back rather than guessing. |
| `--through verify` | **Stop before shipping.** Phase 6's hard gate must hold every PR together, so this skill owns commit, push and PR. |

`--plan` also stops autopilot setting its own `/goal`. Phase 1c set one for this
run, and two evaluators disagreeing about when to stop is worse than none.

**When `SECOND_REPO` is true**, the plan's Implementation Plan must be split into
per-repo subsections, and the file itself must say which one autopilot
implements. Autopilot is single-repo by design and the handoff carries no prompt
beyond the flags: everything it knows comes from the plan file. Check that split
is present before handing over, or autopilot plans the other repo's work as if it
were this one's.

Autopilot returns the files it changed, the gate results, and anything it chose
not to fix. Check `git diff --stat` against the plan's expected file list before
continuing. **If autopilot bails, its bail report is this phase's bail report.**
Do not retry it blind.

## Phase 5: Second repo (conditional)

**Skip entirely if `SECOND_REPO == false`.** Go to Phase 6. Delete this phase if
your project is single-repo.

1. **Pre-flight.** Capture this repo's root first (`ROOT=$(git rev-parse
   --show-toplevel)`), because you come back to it. A sibling checkout is a
   convention, not a guarantee: check it exists and bail saying so if it does not.
   Then branch there with the same slug.
2. **Implement** via a `general-purpose` Task subagent, pointed at the plan's
   section for that repo, told to read `.claude/rules/minimal-code.md` and to
   leave changes unstaged.
3. **Verify-fix loop, max 3 iterations.** Build, test, fix. Same failure twice
   consecutively → **bail**.
4. **Commit and push** that branch.
5. **Return:** `cd "$ROOT"`.

## Phase 6: Ship (HARD GATE)

Command shapes are in `../autopilot/references/ship-templates.md`.

1. **Commit and push.** Conventional commit; the body includes
   `Closes #$ISSUE_NUMBER`. Stage specific files, never `git add -A`. **Include
   the plan file.** `.claude/plans/README.md` requires it in the PR diff, and it
   is the only file in this commit nothing else would stage.
2. **Open the PR.** `gh pr create --base main` (substitute your base branch).
   Capture `PR_NUMBER` and `PR_URL`.
3. **Second PR**, only if `SECOND_REPO == true`. Include the deploy order from
   the Phase 3 findings in its description. Return to this repo root.
4. **Mark the checklist and amend it in.** Write `[x]` with each PR number and
   URL into the plan file, then `git commit --amend --no-edit` the plan file and
   `git push --force-with-lease`. The numbers do not exist until the PRs do, so
   the checklist cannot be filled in before step 2 — without this the PR diff
   carries an all-unchecked checklist, which reads as a failed gate.

### The hard gate

**Iterate over the PR Tracking Checklist.** For every expected entry, verify the
PR is actually open:

```bash
gh pr view "$PR_NUMBER" --json state --jq .state    # must return OPEN
```

If any expected PR is missing or verification fails: try to create it once more.
Still failing → **bail**, showing which PRs succeeded and which did not.

**Print the verified checklist** with each PR number and URL.

This gate exists because a long autonomous run's most common silent failure is
reporting success with a PR that was never opened. Nothing else in the run checks
it.

## Phase 7: Review-fix loop (autonomous)

**Maximum iterations: 5.** Each iteration runs both passes on **every** expected
PR. Thread fetch and resolve commands are in
`../autopilot/references/pr-review-plumbing.md`.

**Pass 1: external review threads.** Filter to `isResolved: false`. Required
changes and suggestions → implement. Questions from humans → reply, leave
unresolved. Bot comments → fix or reply, then auto-resolve.

A PR opened minutes ago usually has no threads. That is expected; see autopilot's
Phase 6 note.

**Pass 2: self-review.** Read `.claude/REVIEW.md` on the first iteration, then
`Skill(skill: 'code-review', args: '<effort from REVIEW.md> <PR_NUMBER>')`. Act
only on findings in files actually modified.

**`/code-review` reviews the current working directory.** For a second repo, `cd`
into that checkout first, or you review the wrong diff and it looks clean.

**Triage** by the severity levels in `.claude/REVIEW.md`. Fix Blocker and Major.
File Minor as an issue rather than growing the diff. Tactical fixes go straight
in; a significant change gets a mini-plan in the session scratchpad (never in
`.claude/plans/` - it is scratch and would land in the PR diff), a condensed
plan-refine loop of at most 2 iterations, then a Task subagent told to follow
`.claude/rules/minimal-code.md`.

Commit and push per repo (`fix: address review findings`), then resolve the
actionable threads.

**Exit:** 0 unresolved actionable threads + 0 Blocker + 0 Major on all PRs →
Phase 8. Three iterations that each still find a Blocker or Major is the signal
to hand back. 5 iterations, or the subagent budget, is the hard stop.

## Phase 8: Report

Templates in `references/templates.md`.

1. **Comment on the issue** with the PR links and the gates that passed.
2. **Refine the PR title and body** to reflect the final state, including the
   review fixes.
3. **Print the flow log**, filled in per phase, with the subagent budget count.

---

## Bail-out protocol

**Run `/goal clear` first.** Phase 1c set a 50-turn goal, and a bail makes its
condition unreachable: leaving it set means the evaluator fires every turn
against something that can no longer come true, which pushes the run straight
past the bail it just hit.

Then present: what was accomplished phase by phase; what failed and why; the PR
Tracking Checklist as it stands; the options (fix manually, change approach,
abort); every artifact (plan file, branches, commits, PRs, issue); and the flow
log up to the bail point.

## Bail-out conditions (complete list)

- Autopilot bailed in Phase 4. Its bail report is this phase's bail report.
- 3 verify-fix iterations exhausted in the second repo.
- The same test failing twice consecutively.
- 5 review-fix iterations exhausted.
- Subagent budget (30) exceeded.
- A "Needs rethinking" verdict from `plan-analyzer`.
- Hard gate failure: an expected PR could not be created after a retry.
- On a protected branch at start.

## Scope and limits

- Best for small-to-medium features, under about 20 files changed.
- Capturing the intent is always interactive. Everything after is not.
- Planning, implementation and verification are `/autopilot`'s. **Edit them
  there, not here.**
- A second repo is sequential: this one first, then that one.
- Deploy order is written into the PR description. Deploy is not automated.
- Session interruption: re-invoke `/build-feature #<issue-number>` to resume from
  investigation.
- Does NOT use interactive skills (`/focused-committer`,
  `/address-pr-comments`). It implements their logic directly.
