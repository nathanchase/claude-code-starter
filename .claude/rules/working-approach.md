# How to Approach Work in This Repo

Match the effort to the task. Most work does not need heavy orchestration — reach for structure only when the task earns it. When in doubt, ask: *does this really need more compute?*

## Match the tool to the task

| The work is… | Do this |
|---|---|
| A small, obvious change (one-liner, rename, clear fix) | Just do it, then verify. No pipeline. |
| Substantial delivery with a verifiable end state (implement an issue/ticket, a design doc, a migration) | `/ship` — it sets a `/goal` and runs resolve → plan → vet → implement → verify → ship across turns |
| A hard end-state you want reached without prompting each turn | Set a **`/goal`** (measurable end state + stated check + a turn bound). An evaluator checks after every turn. |
| Recurring or monitoring work (triage a queue, poll a build, periodic scan) | **`/loop`** on an interval, optionally paired with a `/goal` |
| Genuinely complex fan-out / verify / audit / large migration | A **dynamic Workflow** — compose a harness on the fly (classify-and-act, fan-out-and-synthesize, adversarial verification, loop-until-done) |

Don't force everything through one pipeline. A rigid always-on orchestration adds tokens and generic-ness; the point of dynamic workflows is that Claude builds the right harness *per task*.

## Reusable building blocks

- **`investigator` agent** — spawn (via Task or a Workflow) to research one thing in its own context and report back: bug root cause, feature approach, chore scope, a research question, or a cross-repo trace.
- **`plan-analyzer` skill** — adversarially vet a plan `.md` against the codebase before implementing.
- **`/code-review`** (built-in) — adversarial review of a diff. Prefer it over a bespoke verifier agent.
- **`verify-diff` / `/verify`** — prove no regressions vs. the base branch / confirm behavior in the running app.

Subagents matter because they keep work in **separate context windows**, which structurally counters agentic laziness ("done" at 35/50), self-preferential bias (trusting your own output when verifying), and goal drift over many turns.

## Baseline hygiene (any implementation task)

1. **Branch first.** From the base branch (`main`, or your integration branch): `git checkout <base> && git pull && git checkout -b <type>/<slug>`. Never commit straight to the base branch.
2. **One concern per commit** — use `/focused-committer`.
3. **Verify before shipping** — quality gates green + `/code-review` clean. Fix pre-existing lint/type errors too.
4. **PRs target the base branch.** Never merge or delete branches yourself (human review).

## Don't over-engineer

Dynamic workflows are for *complex, high-value* tasks and can use significantly more tokens. Most coding tasks do not need a panel of reviewers or a fan-out of agents. Start simple; escalate only when the task’s scope or risk demands it.
