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

## Skills

Skills are invoked via slash commands (e.g., `/focused-committer`) or natural language. Each skill lives in its own directory with a `SKILL.md` file.

### Included Skills

| Skill | Command | Purpose |
|-------|---------|---------|
| **ship** | `/ship [task \| #issue \| KEY]` | Any work item → shipped PR. Resolves (GitHub/Jira/freeform), investigates, plans, vets, implements, verifies, ships. Sets a `/goal` to run to completion. |
| **focused-committer** | `/focused-committer` | Smart commit grouping with conventional messages |
| **worktree-workflow** | `/worktree-workflow` | Git worktree management for isolated development |
| **branches-cleanup** | `/branches-cleanup` | Auto-cleanup of merged branches |
| **address-pr-comments** | `/address-pr-comments` | Resolve PR review comments systematically |
| **browser-debug** | `/browser-debug` | Browser inspection via MCP tools |
| **testing:test-runner** | `/testing:test-runner` | Execute test suites |
| **testing:unit-tests** | `/testing:unit-tests` | Generate unit tests |
| **testing:e2e-tests** | `/testing:e2e-tests` | Generate E2E tests |
| **testing:test-coverage** | `/testing:test-coverage` | Coverage analysis and expansion |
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

## Agents

Agents are reusable **subagents** — spawned via the Task tool or inside a dynamic Workflow. Each runs in its own context window, so only the result returns to the main session (which counters agentic laziness, self-preferential bias, and goal drift). They're defined in `.claude/agents/`.

### Included Agents

| Agent | Trigger | Purpose |
|-------|---------|---------|
| **investigator** | Spawned by `/ship` or a Workflow | Researches one thing → reports back. Parameterized by the caller's prompt: bug root cause, feature approach, chore scope/risk, research question, or cross-repo trace. |
| **prd-orchestrator** | "Let's build [feature]" | Full PRD → tasks → implementation workflow |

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
- **Working approach** (`working-approach.md`) - Match the tool to the task: routine work → just do it; substantial delivery → `/ship`; hard end-state → `/goal`; recurring → `/loop`; complex fan-out → a dynamic Workflow. Deliberately *not* an always-on pipeline.
- **Minimal code** (`minimal-code.md`) - YAGNI decision ladder that governs all code output. Auto-loads, so it covers every inline code-writing skill; subagents that write code (e.g. `prd-orchestrator`, `investigator`, `/ship`'s implementers) are told to follow it explicitly since they don't inherit session rules.
- **Framework-specific rules** - Hydration prevention, API patterns, etc.

## Dynamic Workflows, `/goal`, and `/loop`

This starter deliberately avoids one always-on orchestration pipeline. Claude can write its own harness per task, so heavy predefined workflows are usually unnecessary and burn tokens. **Match the tool to the task** (see `rules/working-approach.md`):

| Primitive | Use it for | Notes |
|-----------|-----------|-------|
| **`/ship`** | A work item → merged PR | Sets a `/goal`, runs plan → vet → implement → verify → ship |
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

> No `Stop` hook for memory: Claude Code's built-in [auto memory](https://code.claude.com/docs/en/memory) handles automatic, per-session learning natively (machine-local). The starter keeps only the committed, team-shared `project-knowledge.md` layer, curated by promotion rather than written by a hook.

## Requirements

Some skills need external tools, MCP servers, or per-project values. Configure what you use:

| Dependency | Needed by | Setup |
|------------|-----------|-------|
| **Base branch + quality-gate commands** | `/ship`, `verify-diff` | Replace the generic placeholders (default base branch is `main`; wire in your typecheck/lint/test commands) |
| **`/goal`** (Claude Code v2.1.139+) | `/ship` | Sets the completion condition the pipeline runs toward; follow the condition manually if unavailable |
| **GitHub CLI (`gh`)**, authenticated | `/ship` (GitHub items), `address-pr-comments` | Reads issues, opens PRs, resolves review threads |
| **Chrome DevTools MCP** | `browser-debug`, `performance-audit` | `ToolSearch("chrome-devtools")` |
| **Atlassian MCP** | `jira-attachments`, `/ship` (Jira items) | Jira issue metadata via the connected MCP |
| **`ATLASSIAN_EMAIL` / `ATLASSIAN_API_TOKEN` / `ATLASSIAN_SITE`** | `jira-attachments` | Shell env vars for downloading attachment bytes (token: id.atlassian.com/manage-profile/security/api-tokens) |
| **Error-monitor MCP** (e.g. Sentry) | `investigator` (optional, bug lens) | Only if wired up; degrades gracefully without it |

## Usage Patterns

### Ship a work item (issue / ticket / task)
```
/ship #123                 # or a Jira KEY, a URL, or a freeform description
# → resolves the item, sets a /goal, and runs
#   investigate → plan → adversarial vet → implement → verify → PR
#   across turns until the goal's completion condition holds
```

### New Feature Development (manual)
```
1. Plan feature (use plan mode)
2. /worktree-workflow (create isolated branch)
3. Implement changes
4. /testing:unit-tests (create tests)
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
1. /testing:test-coverage status
2. /testing:unit-tests [target]
3. /testing:test-coverage status (verify improvement)
```
