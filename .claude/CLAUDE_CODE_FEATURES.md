# Claude Code Features: Skills, Agents & Hooks

This document explains the Claude Code features included in this starter and how to use them effectively.

## Feature Types

| Feature | Location | Purpose |
|---------|----------|---------|
| **Skills** | `.claude/skills/` | Reusable slash-command workflows |
| **Agents** | `.claude/agents/` | Multi-step workflow orchestration |
| **Rules** | `.claude/rules/` | Auto-loaded context every session |
| **Hooks** | `.claude/settings.json` | Automated actions on events |
| **Context** | `.claude/context/` | On-demand reference documentation |
| **Review policy** | `.claude/REVIEW.md` | What a review covers, how hard it looks, what it must not report |
| **Plans** | `.claude/plans/` | Committed plan artifacts, one per piece of work in flight |

## Skills

Skills are invoked via slash commands (e.g., `/focused-committer`) or natural language. Each skill lives in its own directory with a `SKILL.md` file.

### Included Skills

| Skill | Command | Purpose |
|-------|---------|---------|
| **build-feature** | `/build-feature [desc \| #issue]` | Feature large enough to need a task list. Captures intent interactively, generates tasks, then drives `/autopilot --through verify` behind a hard PR gate. |
| **console-smoke** | `/console-smoke` | Drives a real browser over your routes and collects every console error, page error, failed request and 4xx. |
| **autopilot** | `/autopilot [task \| #issue]` | **The execution engine.** Plan-refine → implement → verify-fix → ship → review-fix → report. Autonomous by default; takes `--plan`, `--vetted`, `--ask`, `--through verify`. |
| **ship** | `/ship [task \| #issue \| KEY]` | The front end. Resolves the item (GitHub/Jira/freeform, incl. images), branches, investigates, plans, adversarially vets, sets a `/goal`, then hands to `/autopilot`. |
| **focused-committer** | `/focused-committer` | Smart commit grouping with conventional messages |
| **branches-cleanup** | `/branches-cleanup` | Auto-cleanup of merged branches |
| **address-pr-comments** | `/address-pr-comments` | Resolve PR review comments systematically |
| **browser-debug** | `/browser-debug` | Browser inspection via MCP tools |
| **testing-test-runner** | `/testing-test-runner` | Execute test suites |
| **testing-unit-tests** | `/testing-unit-tests` | Generate unit tests |
| **testing-e2e-tests** | `/testing-e2e-tests` | Generate E2E tests |
| **testing-test-coverage** | `/testing-test-coverage` | Coverage analysis and expansion |
| **jira-attachments** | `/jira-attachments [KEY]` | Fetch & view Jira image/file attachments (used by `/ship` for Jira items) |
| **verify-diff** | `/verify-diff` | Diff test/type/lint results vs. the base branch |
| **plan-analyzer** | `/plan-analyzer [plan.md]` | Vet a plan against the codebase; return a readiness verdict |
| **techdebt** | `/techdebt` | Scan for dead code, duplication, unused deps, TODOs, big files |
| **performance-audit** | `/performance-audit [url]` | Core Web Vitals audit with DOM attribution (Chrome DevTools MCP) |
| **playwright-cli** | `/playwright-cli` | Scripted browser automation |
| **writing-great-skills** | `/writing-great-skills` | Reference for authoring skills |

> Some skills need external tools or per-project values (base branch, quality-gate commands, MCP servers, Atlassian env vars). See **Requirements** below and the [README](../README.md#requirements).

### Creating Your Own Skills

Create a new directory under `.claude/skills/` with a `SKILL.md`:

```markdown
---
name: my-skill
description: What this skill does
---

# My Skill

Instructions for Claude to follow when this skill is invoked.

## Invocation
- `/my-skill` - Default behavior
- `/my-skill [arg]` - With arguments

## Instructions
1. Step one
2. Step two
```

Skills can also include shell scripts, TypeScript files, or other helpers alongside the SKILL.md.

**Three rules that nothing warns you about:**

1. **Keep the tree flat.** Project skills are discovered exactly one level deep — `.claude/skills/<name>/SKILL.md`. A `SKILL.md` one directory deeper never enters the model's skill listing, so Claude can never reach for it, and `claude plugin validate` passes on a nested tree anyway. Use a `<parent>-<leaf>` name instead of a folder: `testing-unit-tests`, not `testing/unit-tests`.
2. **`name:` must equal the folder name, and must not contain a colon.** `name: testing:unit-tests` does not resolve.
3. **Put the triggers in the description.** An agent that does not know a skill exists still has to recognise its own situation in that one sentence. Write *what it covers*, then *the concrete situations that should make you load it*.

**Two invocation keys control who can reach a skill**, and they are independent:

```yaml
disable-model-invocation: true    # user-only — Claude cannot reach it unprompted
user-invocable: false             # Claude-only — keep it out of the slash-command list
```

Set `disable-model-invocation: true` for exactly two things: reference docs whose examples contradict your conventions, and skills that change state outside the working tree (deleting branches, closing issues, pushing commits). Set it explicitly on every skill — an absent key defaults to `false` and just makes the audit unreadable.

Reference skills that hold durable repo knowledge take the opposite pairing: `disable-model-invocation: false` with `user-invocable: false`. See **Where the knowledge lives** in `rules/project-knowledge.md` for that convention and when to add one.

For an unattended skill, also set `disallowed-tools: AskUserQuestion`. Prose saying "runs unattended" is a request, not enforcement — and the setting is turn-scoped, so it also covers any skill this one dispatches.

## Review policy and plan artifacts

Two committed artifacts that keep autonomous runs honest:

**`.claude/REVIEW.md`** is the review policy: five passes, four severity levels (Blocker / Major / Minor / Note), the effort level a diff of that size gets, and the standing exclusions. `/code-review`, `/autopilot` and `/ship` all read it rather than each carrying a copy and picking an effort level by feel. Effort is measured in lines of *source* changed, not prose — otherwise a large docs diff lands in the most expensive tier for nothing.

**`.claude/plans/`** holds one committed plan file per piece of work in flight, named `<issue#>-<slug>.md`. Committing is the point: a plan written to `~/.claude/` is machine-local, so it never reaches a teammate and never gets reviewed. Four required sections and the handoff test are in `.claude/plans/README.md`.

The tracker issue stays the **intent** artifact (problem, outcome, affected systems, constraints, non-goals) and the plan file is the **spec**. Don't add a third file for intent: the board, the `Closes #N` chain and every automation key on the issue number.

## Agents

Agents are reusable **subagents** — spawned via the Task tool or inside a dynamic Workflow. Each runs in its own context window, so only the result returns to the main session (which counters agentic laziness, self-preferential bias, and goal drift). They're defined in `.claude/agents/`.

### Included Agents

| Agent | Trigger | Purpose |
|-------|---------|---------|
| **investigator** | Spawned by `/ship`, `/autopilot` or a Workflow | Researches one thing → reports back. Parameterized by the caller's prompt: bug root cause, feature approach, chore scope/risk, research question, or cross-repo trace. |


One parameterized `investigator` replaces the old fleet of five near-identical investigation agents. Diff-review is handled by the built-in `/code-review` (and, for high-value work, an adversarial-verification Workflow) rather than a bespoke verifier agent — see the dynamic-workflow guidance below.

### Creating Your Own Agents

```markdown
---
name: my-agent
description: What this agent orchestrates
model: inherit
---

# My Agent

Multi-step workflow instructions...
```

Agent frontmatter options:
- `name` - Agent identifier
- `description` - When to trigger this agent
- `model` - Which model to use (sonnet, opus, haiku, or inherit)
- `color` - Optional terminal color

## Rules

Files in `.claude/rules/` are automatically loaded at the start of every session. Use them for:

- **Project knowledge** (`project-knowledge.md`) - Committed, team-shared memory (architecture decisions, conventions, gotchas). Auto-loads for every author via source control. Curated by promotion — this is the shared layer that Claude's machine-local [auto memory](https://code.claude.com/docs/en/memory) can't provide.
- **Working approach** (`working-approach.md`) - Match the tool to the task: routine work → just do it; unattended delivery → `/autopilot`; a tracker item → `/ship`; hard end-state → `/goal`; recurring → `/loop`; complex fan-out → a dynamic Workflow. Also holds the `/goal` discipline (when one is worth setting) and the model/effort routing ladder for subagents. Deliberately *not* an always-on pipeline.
- **Minimal code** (`minimal-code.md`) - YAGNI decision ladder that governs all code output. Auto-loads, so it covers every inline code-writing skill; subagents that write code (e.g. `investigator`, `/autopilot`'s implementer) are told to follow it explicitly since they don't inherit session rules.
- **Framework-specific rules** - Hydration prevention, API patterns, etc.

## Dynamic Workflows, `/goal`, and `/loop`

This starter deliberately avoids one always-on orchestration pipeline. Claude can write its own harness per task, so heavy predefined workflows are usually unnecessary and burn tokens. **Match the tool to the task** (see `rules/working-approach.md`):

| Primitive | Use it for | Notes |
|-----------|-----------|-------|
| **`/autopilot`** | Any bug, feature or chore, delivered unattended | The engine: plan-refine → implement → verify-fix → ship → review-fix |
| **`/ship`** | A tracker item → merged PR | Resolves the item, plans, vets, sets a `/goal`, hands to `/autopilot` |
| **`/build-feature`** | A feature that needs a task list first | Interviews for the intent, writes the issue, generates tasks, then `/autopilot --through verify` behind a hard PR gate |
| **`/goal <condition>`** | Any task with a verifiable end state | A fast model checks the condition after each turn and keeps Claude going until it holds. Write a *measurable* condition + a turn bound. Requires v2.1.139+. |
| **`/loop <interval> <cmd>`** | Recurring / monitoring work | e.g. `/loop 1d /techdebt`, polling a build, continuous triage |
| **Dynamic Workflow** | Complex fan-out / verify / audit / migration | Claude composes a harness on the fly. Patterns: classify-and-act, fan-out-and-synthesize, adversarial verification, loop-until-done. |

**When *not* to reach for a workflow:** most coding tasks don't need a panel of reviewers or a fan-out of agents. Ask "does this really need more compute?" — start simple, escalate only when scope or risk demands it.

## Hooks

Hooks in `settings.json` automate actions in response to events:

### PostToolUse Hooks
Run after specific tool invocations:
- **After `git pull`** - Auto-cleanup merged branches
- **After `Write|Edit`** - Auto-format changed files with linter

**A hook reads its input as JSON on stdin.** There is no `$TOOL_INPUT_FILE_PATH` environment variable. Pull the path out with `jq`:

```sh
f=$(jq -r ".tool_input.file_path // empty")
```

### Hooks as blocking gates

A hook that **exits 2** blocks the tool call and hands its stderr back to Claude as text to fix. That makes it the right place for the traps nothing else catches — a naming rule the build happily compiles, a dangerous call in the wrong context, a linter your `lint` script does not cover. Typecheck, lint and the build all pass on those, so a gate is the only thing that stops them.

Write one when all three hold: the mistake is silent, it is cheap to detect from the file path or contents, and a false positive is easy to recognise. Blank out comments and string literals before scanning contents, or the gate fires on its own documentation.

> No `Stop` hook for memory: Claude Code's built-in [auto memory](https://code.claude.com/docs/en/memory) handles automatic, per-session learning natively (machine-local). The starter keeps only the committed, team-shared `project-knowledge.md` layer, curated by promotion rather than written by a hook.

## Requirements

Some skills need external tools, MCP servers, or per-project values. Configure what you use:

| Dependency | Needed by | Setup |
|------------|-----------|-------|
| **Base branch + quality-gate commands** | `/autopilot`, `/ship`, `/build-feature`, `verify-diff` | Replace the generic placeholders (default base branch is `main`; wire in your typecheck/lint/test commands) |
| **`/goal`** (Claude Code v2.1.139+) | `/ship`, `/build-feature`, `/autopilot` | Sets the completion condition the pipeline runs toward; follow the condition manually if unavailable |
| **`@playwright/test` + Chromium + `curl`** | `console-smoke` | A real browser to drive, and curl for the well-known probe |
| **GitHub CLI (`gh`)**, authenticated | `/autopilot`, `/ship`, `/build-feature`, `address-pr-comments` | Reads issues, opens PRs, resolves review threads |
| **`jq`** | The `Write\|Edit` formatter hook | Hooks read JSON on stdin. No `jq`, no file path, and the hook silently does nothing |
| **Chrome DevTools MCP** | `browser-debug`, `performance-audit` | `ToolSearch("chrome-devtools")` |
| **Atlassian MCP** | `jira-attachments`, `/ship` (Jira items) | Jira issue metadata via the connected MCP |
| **`ATLASSIAN_EMAIL` / `ATLASSIAN_API_TOKEN` / `ATLASSIAN_SITE`** | `jira-attachments` | Shell env vars for downloading attachment bytes (token: id.atlassian.com/manage-profile/security/api-tokens) |
| **Error-monitor MCP** (e.g. Sentry) | `investigator` (optional, bug lens) | Only if wired up; degrades gracefully without it |

## Usage Patterns

### Ship a work item (issue / ticket / task)
```
/ship #123                 # or a Jira KEY, a URL, or a freeform description
# → /ship     resolves the item (+images), branches, investigates,
#             plans, adversarially vets, sets a /goal
# → /autopilot plan-refine → implement → verify-fix → ship
#             → review-fix → report
# The review-fix loop runs AFTER the PR is open. That is the step a
# front end carrying its own copy of the engine always loses.

/autopilot "fix the stale cache header on /search"   # engine directly, no tracker item
```

### New Feature Development (manual)
```
1. Plan feature (use plan mode)
2. Branch from the base branch
3. Implement changes
4. /testing-unit-tests (create tests)
5. /focused-committer (commit changes)
6. Create PR
```

### Code Review Response
```
1. /address-pr-comments (fetch and resolve)
2. /focused-committer (commit fixes)
3. Push changes
```

### Coverage Expansion
```
1. /testing-test-coverage status
2. /testing-unit-tests [target]
3. /testing-test-coverage status (verify improvement)
```
