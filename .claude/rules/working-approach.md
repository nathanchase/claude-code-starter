# How to Approach Work in This Repo

Match the effort to the task. Most work does not need heavy orchestration — reach for structure only when the task earns it. When in doubt, ask: *does this really need more compute?*

## Match the tool to the task

| The work is… | Do this |
|---|---|
| A small, obvious change (one-liner, rename, clear fix) | Just do it, then verify. No pipeline. |
| Any bug, feature or chore to deliver unattended | `/autopilot` — the execution engine. Plan-refine → implement → verify-fix → ship → review-fix. Autonomous by default |
| A tracker item to ship end-to-end (GitHub issue, Jira ticket) | `/ship` — resolve the item (images too) → branch → investigate → plan → adversarial vet → set the goal, then hands to `/autopilot` |
| A feature big enough to need a task list first | `/build-feature` — interview for the intent, write the issue, generate tasks, then drive `/autopilot --through verify` behind a hard PR gate. User-invoked only |
| A hard end-state you want reached without prompting each turn | Set a **`/goal`** (measurable end state + stated check + a turn bound). An evaluator checks after every turn. |
| Recurring or monitoring work (triage a queue, poll a build, periodic scan) | **`/loop`** on an interval, optionally paired with a `/goal` |
| Genuinely complex fan-out / verify / audit / large migration | A **dynamic Workflow** — compose a harness on the fly (classify-and-act, fan-out-and-synthesize, adversarial verification, loop-until-done) |

**Which front end.** `/ship` takes an item that already exists and is small enough to plan in one pass - a bug, a tweak, a well-scoped ticket. `/build-feature` is for work that needs a task list before anyone can plan it, and it starts by *creating* the issue through an interview. If you can already state the acceptance criteria, use `/ship`; if the first honest answer is "it depends what we decide", use `/build-feature`. `/build-feature` is user-invoked only, so Claude will not reach for it on its own.

**One engine, one place to change it.** `/autopilot` owns plan-refine, implement, verify-fix, ship and review-fix. A front end like `/ship` owns only what autopilot does not do, and calls it for the rest. Change the execution methodology in `/autopilot` and every front end inherits it — that is the point. Front ends that carry their own copy drift, and the step that goes missing first is the review loop *after* the PR is open, so work shipped that way quietly gets less review than the same work run through the engine.

Don't force everything through one pipeline. A rigid always-on orchestration adds tokens and generic-ness; the point of dynamic workflows is that Claude builds the right harness *per task*.

## Reusable building blocks

- **`investigator` agent** — spawn (via Task or a Workflow) to research one thing in its own context and report back. Name the lens in the prompt: bug root cause, feature approach, chore scope & risk, research question, or cross-repo trace.
- **`/plan-analyzer` skill** — adversarially vet a plan `.md` against the codebase before implementing.
- **`/code-review`** (built-in) — adversarial review of a diff. Prefer it over a bespoke verifier agent. **Read `.claude/REVIEW.md` first** — it sets the passes, the severity levels, the effort level for a diff of that size, and the standing exclusions. Don't pick an effort level by feel.
- **`/verify-diff`** — prove no regressions vs. the base branch before pushing.

Subagents matter because they keep work in **separate context windows**, which structurally counters agentic laziness ("done" at 35/50), self-preferential bias (trusting your own output when verifying), and goal drift over many turns.

### Setting a `/goal`

A `/goal` runs a fast evaluator after every turn and keeps the session going until the condition holds. It exists to counter one specific failure: calling a long run done at 35 out of 50. It is not free, so set one only when all three hold:

1. **The run is long enough to drift** — many turns, unattended stretches.
2. **The end state is machine-checkable** — a PR is open, a command exits 0, a thread count is zero. Not "the code is good".
3. **Stopping early is a real failure**, not just a smaller result.

A durable condition has a **single measurable end state**, the **stated check** that proves it, **constraints that must not change**, and a **turn bound**:

```
/goal <end state>, proven by <check> — without <constraint>, or stop after <N> turns
```

Two rules that keep goals from fighting the workflow:

- **One goal per run, set by whoever owns the run.** A front end that drives `/autopilot` sets the goal; autopilot does not set a second one. Nested goals mean two evaluators disagreeing about when to stop.
- **A bail-out condition always beats the goal.** The iteration caps, the subagent budget and the "same test failing twice" rule exist because grinding is the wrong answer. The goal must never push past one. When a skill bails, the goal ends with it.

**Do not add one to a report-only skill.** `/techdebt`, `/performance-audit` and anything else that ends at "a report exists" make the condition trivially true the moment the report is written. The evaluator has nothing to check and costs a turn each time.

### Model and effort routing for subagents

Agent frontmatter stays `model: inherit` — the caller picks the model per spawn, so a pin in frontmatter never silently overrides the call site.

- **Default (most tasks) → the standard model at high effort**: verification, Explore and search sweeps, investigator's *chore scope & risk* and *research question* lenses, routine implementation and review work.
- **Complex tasks → the strongest model at high effort**: investigator's *bug root cause* and *cross-repo trace* lenses, adversarial review or vetting of a risky diff, architectural planning. Anything where a wrong conclusion is expensive.
- **Less complex tasks → the standard model at medium effort**: simple, well-scoped mechanical work (a rename sweep, a formatting check, a needle search).
- **Floors**: never the cheapest tier of model, and never `low` effort. That holds for any subagent and any `/code-review` run, at any size.

## Baseline hygiene (any implementation task)

1. **Branch first.** From the base branch (`main`, or your integration branch): `git checkout <base> && git pull && git checkout -b <type>/<slug>`. Never commit straight to the base branch.
2. **Plans are committed artifacts.** Write them to `.claude/plans/<issue#>-<slug>.md`, not `~/.claude/`. Rules in `.claude/plans/README.md`. A plan in your home directory is machine-local: it never reaches a teammate and never gets reviewed.
3. **One concern per commit** — use `/focused-committer`. Stage specific files; never `git add -A`, which sweeps up whatever someone else is editing in their own editor.
4. **Verify before shipping** — quality gates green, and `/code-review` clean at the effort `.claude/REVIEW.md` sets. Fix pre-existing lint and type errors you encounter, except the known long-standing failures listed in `project-knowledge.md`; fix those opportunistically, and do not let one block an unrelated PR.
5. **PRs target the base branch.** Never merge or delete branches yourself (human review).
6. **Update the shared knowledge** when a session surfaces a new decision, pitfall, or pattern. Promote team-worthy learnings into `.claude/rules/project-knowledge.md`, or a `kb-*` skill when they run longer than a few lines.

## Don't over-engineer

Dynamic workflows are for *complex, high-value* tasks and can use significantly more tokens. Most coding tasks do not need a panel of reviewers or a fan-out of agents. Start simple; escalate only when the task's scope or risk demands it.
