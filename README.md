# Claude Code Starter

A battle-tested starter template for configuring [Claude Code](https://docs.anthropic.com/en/docs/claude-code) on any project. Includes skills, agents, hooks, rules, and methodologies developed through real-world usage on a production application.

Copy these files into your project, customize the placeholders, and get a fully-configured Claude Code environment with persistent memory, automated workflows, and intelligent development assistance.

## Quick Start

```bash
# Clone this repo
git clone https://github.com/<your-username>/claude-code-starter.git

# Copy into your project
cp -r claude-code-starter/.claude /path/to/your/project/
cp claude-code-starter/CLAUDE.md /path/to/your/project/
cp claude-code-starter/AGENTS.md /path/to/your/project/

# Customize
# 1. Edit AGENTS.md — fill in your tooling, standards, and conventions
# 2. Edit .claude/settings.json — adjust permissions, hooks, and linter commands
# 3. Seed .claude/rules/project-knowledge.md — team-shared, committed facts (grows over time)
# 4. Start a Claude Code session and it will read everything automatically
```

## How It Works

```
CLAUDE.md ──@──> AGENTS.md (single source of truth for project standards)
                     │
                     ├── Tooling commands
                     ├── Code standards
                     ├── Git workflow
                     └── Terminology

.claude/
├── settings.json ────── Hooks, permissions, spinner verbs
├── rules/ ───────────── Auto-loaded every session
│   ├── project-knowledge.md    (committed, team-shared memory — decisions, conventions, gotchas)
│   ├── working-approach.md     (match the tool to the task: /ship, /goal, /loop, Workflows)
│   └── minimal-code.md         (YAGNI ladder governing all code output)
├── agents/ ──────────── Reusable subagents (own context windows)
│   ├── investigator.md         (research one thing → report: bug/feature/chore/research/cross-repo)
│   └── prd-orchestrator.md     (idea → PRD → tasks → implementation)
├── skills/ ──────────── Slash-command workflows
│   ├── ship/                   (any work item → shipped PR, driven by a /goal)
│   ├── focused-committer/      (smart commit grouping)
│   ├── branches-cleanup/       (auto-cleanup merged branches)
│   ├── address-pr-comments/    (resolve PR review threads)
│   ├── browser-debug/          (Chrome DevTools inspection)
│   ├── testing/                (test runner, unit, e2e, coverage)
│   ├── jira-attachments/       (fetch & view Jira image/file attachments)
│   ├── verify-diff/            (diff test results vs. base branch)
│   ├── plan-analyzer/          (vet a plan .md against the codebase)
│   ├── techdebt/               (scan for dead code, dupes, TODOs, big files)
│   ├── performance-audit/      (Core Web Vitals audit via Chrome DevTools)
│   ├── playwright-cli/         (scripted browser automation)
│   └── writing-great-skills/   (reference for authoring skills)
└── context/ ─────────── On-demand reference docs
    └── README.md               (how to use context files)
```

## Core Concepts

### CLAUDE.md & AGENTS.md

`CLAUDE.md` is the entry point Claude Code reads at session start. It uses the `@AGENTS.md` syntax to reference a separate file that contains all project standards. This separation keeps the entry point clean while allowing `AGENTS.md` to serve as a shared source of truth (other AI tools like Gemini can reference the same file via their own `GEMINI.md`).

**What goes in AGENTS.md:**
- Package manager and commands
- Testing framework and commands
- Code standards and patterns
- File naming conventions
- Git workflow (branching, commits, PRs)
- Project-specific terminology
- Subagent usage guidelines

### Rules (Auto-loaded Context)

Files in `.claude/rules/` are automatically loaded at the start of every Claude Code session. They don't need to be referenced anywhere — their presence is enough.

**Included rules:**

| File | Purpose |
|------|---------|
| `project-knowledge.md` | Committed, team-shared memory: architecture decisions, conventions, and gotchas — benefits all authors via source control |
| `working-approach.md` | Match the tool to the task: `/ship`, `/goal`, `/loop`, or a dynamic Workflow |
| `minimal-code.md` | YAGNI decision ladder governing all code output |

**Add your own rules** for things Claude should always know:
- API integration patterns
- Framework-specific gotchas (e.g., hydration error prevention)
- Architecture constraints

### Skills (Slash Commands)

Skills are reusable workflows invoked via `/skill-name` or natural language. Each skill has a `SKILL.md` with YAML frontmatter and markdown instructions.

```yaml
---
name: my-skill
description: What this skill does and when to use it
---
```

Skills can include helper scripts (`.sh`, `.ts`) alongside the SKILL.md.

### Agents (Workflow Orchestration)

Agents handle complex multi-phase workflows with checkpoints and user confirmation between phases. They're defined in `.claude/agents/` with similar frontmatter.

```yaml
---
name: my-agent
description: What this agent orchestrates
model: inherit   # sonnet, opus, haiku, or inherit
color: green     # optional terminal color
---
```

### Hooks (Automation)

Hooks in `settings.json` trigger actions automatically:

| Hook | Event | Action |
|------|-------|--------|
| `PostToolUse` (git pull) | After pulling | Cleans up merged branches |
| `PostToolUse` (Write/Edit) | After file changes | Auto-formats with linter |

### Permissions

The `permissions` block in `settings.json` controls what Claude can do without asking:

```json
{
  "allow": ["Bash(git:*)", "Read(**/*)", ...],
  "ask": ["Bash(curl:*)", ...],
  "deny": ["Edit(.git/**/*)", "Edit(node_modules/**/*)", ...],
  "defaultMode": "dontAsk"
}
```

- **allow** — Claude can use these freely
- **ask** — Claude must ask before using these
- **deny** — Claude cannot use these at all
- **defaultMode** — What happens for unlisted tools (`dontAsk` = deny by default)

## Skills Reference

| Skill | Command | Description |
|-------|---------|-------------|
| Ship | `/ship [task \| #issue \| JIRA-KEY]` | Any work item → shipped PR. Resolves the item (GitHub / Jira / freeform, incl. images), investigates, plans, adversarially vets, implements, verifies, ships. Sets a `/goal` to run to completion. |
| Focused Committer | `/focused-committer` | Analyzes changes, groups files by logical concern, proposes conventional commit messages, gets approval before committing |
| Branches Cleanup | `/branches-cleanup` | Finds branches merged into the base branch and deletes them locally |
| Address PR Comments | `/address-pr-comments` | Fetches unresolved review threads, proposes fixes, implements approved changes, resolves threads |
| Browser Debug | `/browser-debug` | Connects to browser via MCP tools, checks console errors, captures screenshots, identifies issues |
| Test Runner | `/testing:test-runner` | Executes test suites with proper server management and debugging options |
| Unit Tests | `/testing:unit-tests` | Generates unit tests for components, modules, stores following project patterns |
| E2E Tests | `/testing:e2e-tests` | Creates Playwright E2E tests for user workflows with proper setup |
| Test Coverage | `/testing:test-coverage` | Analyzes coverage, identifies high-impact testing opportunities, tracks progress |
| Jira Attachments | `/jira-attachments [KEY]` | Downloads and views image/file attachments from a Jira ticket (metadata via MCP, bytes via API token). Used by `/ship` for Jira items. |
| Verify Diff | `/verify-diff` | Runs tests/typecheck/lint on the current branch vs. the base branch and reports regressions before push |
| Plan Analyzer | `/plan-analyzer [plan.md]` | Verifies a plan's file references, assumptions, and risks against the actual codebase; returns a readiness verdict |
| Techdebt | `/techdebt` | Scans for duplicated code, dead exports, unused deps, TODO/FIXME, and oversized files |
| Performance Audit | `/performance-audit [url]` | Audits Core Web Vitals (LCP/INP/CLS) with DOM-element attribution via Chrome DevTools MCP |
| Playwright CLI | `/playwright-cli` | Scripted browser automation: navigate, fill forms, screenshot, extract, trace |
| Writing Great Skills | `/writing-great-skills` | Reference for authoring predictable, well-structured skills |

## Agents Reference

| Agent | Trigger | Description |
|-------|---------|-------------|
| Investigator | Spawned during `/ship` or a Workflow | Researches one thing in its own context and reports back — a bug root cause, feature approach, chore scope/risk, research question, or cross-repo trace. Parameterized by the caller's prompt. |
| PRD Orchestrator | "Let's build [feature]" | Guides complete feature development: PRD creation → task generation → step-by-step implementation with checkpoints |

> One parameterized `investigator` replaces the old fleet of five near-identical investigation agents. Diff-review is handled by the built-in `/code-review` (and, for high-value work, an adversarial-verification Workflow) rather than a bespoke verifier agent. See **Requirements** for the per-project values these assume.

## Requirements

Most skills work out of the box, but some depend on external tools, MCP servers, or per-project values. Configure what the skills you plan to use need:

### Per-project values (workflow skills)

`/ship` and `verify-diff` are written against generic placeholders. Before relying on them, set the real values (they're called out inline in each SKILL.md):

- **Base branch** — they default to `main`; change to `develop` or your integration branch.
- **Quality-gate commands** — your project's typecheck / lint / test commands (read from `package.json` scripts or your build config). These skills say "run the quality gates"; wire in the concrete commands.
- **Git identity** — assumed already configured (`git config user.name/email`); the skills don't set it.
- **`/goal` support** — `/ship` sets a `/goal` (requires Claude Code v2.1.139+). If unavailable, follow the same completion condition manually.

### CLI tools

| Tool | Needed by | Notes |
|------|-----------|-------|
| **GitHub CLI (`gh`)**, authenticated | `/ship` (GitHub items), `address-pr-comments` | Reads issues, opens PRs, resolves review threads |
| **`playwright-cli`** | `playwright-cli`, `browser-debug`, e2e testing | Scripted browser automation |

### MCP servers

Add only the ones whose skills you use — either with the `claude mcp add` CLI, or by committing a `.mcp.json` at your project root (shared with everyone who clones the repo).

| MCP server | Needed by | Get it from |
|------------|-----------|-------------|
| **Chrome DevTools** | `browser-debug`, `performance-audit` | [github.com/ChromeDevTools/chrome-devtools-mcp](https://github.com/ChromeDevTools/chrome-devtools-mcp) — runs locally via `npx` |
| **Atlassian** (Jira) | `jira-attachments`, `/ship` (Jira items) | [Atlassian Remote MCP](https://www.atlassian.com/platform/remote-mcp-server) — hosted, OAuth. Provides issue metadata; also needs the env vars below for attachment bytes |
| **Sentry** (or your error monitor) | `investigator` (optional bug lens) | [mcp.sentry.dev](https://mcp.sentry.dev) — hosted, OAuth. Other error monitors ship their own MCP; skip if you have none |

**Add via the CLI:**

```bash
# Local (stdio) server — launched via npx
claude mcp add chrome-devtools -- npx chrome-devtools-mcp@latest

# Remote (hosted) servers — you'll authenticate in-session (run /mcp)
claude mcp add --transport http sentry https://mcp.sentry.dev/mcp
claude mcp add --transport http atlassian https://mcp.atlassian.com/v1/mcp/authv2
```

**Or commit a `.mcp.json`** at the project root so the whole team gets the same servers:

```json
{
  "mcpServers": {
    "chrome-devtools": { "command": "npx", "args": ["chrome-devtools-mcp@latest"] },
    "sentry":    { "type": "http", "url": "https://mcp.sentry.dev/mcp" },
    "atlassian": { "type": "http", "url": "https://mcp.atlassian.com/v1/mcp/authv2" }
  }
}
```

Hosted servers prompt for OAuth on first use — run `/mcp` to authenticate and check status. Endpoints change occasionally; confirm the current URL from each server's page linked above.

### Environment variables (Jira)

`jira-attachments` (used by `/ship` for Jira items) downloads attachment binaries via a personal Atlassian API token. Add to your shell profile:

```sh
export ATLASSIAN_EMAIL="you@example.com"          # email on your Atlassian account
export ATLASSIAN_API_TOKEN="…"                     # id.atlassian.com/manage-profile/security/api-tokens
export ATLASSIAN_SITE="your-site.atlassian.net"    # your Jira Cloud site host
```

## Methodologies

### Dynamic Workflows, `/goal`, and `/loop`

The starter favors **matching the tool to the task** over one always-on pipeline (`.claude/rules/working-approach.md` encodes this). Claude now writes its own harness per task, so heavy predefined orchestration is usually unnecessary — and burns tokens. Ask *"does this really need more compute?"* before escalating.

| Primitive | Use it for | How |
|-----------|-----------|-----|
| **`/ship`** | Taking a work item to a merged PR | Resolves any input (GitHub / Jira / freeform), sets a `/goal`, and runs plan → vet → implement → verify → ship |
| **`/goal <condition>`** | Any task with a verifiable end state | A fast-model evaluator checks after every turn and keeps Claude going until the condition holds. Write a *measurable* condition (test result, exit code, empty queue) with a turn bound. |
| **`/loop <interval> <cmd>`** | Recurring / monitoring work | Re-runs on a time interval — continuous triage, polling a build, periodic `/techdebt` scans |
| **Dynamic Workflow** | Complex fan-out / verify / audit / migration | Claude composes a harness on the fly: classify-and-act, fan-out-and-synthesize, adversarial verification, loop-until-done. Subagents run in isolated context windows. |

Subagents (like the `investigator` agent) matter because separate context windows structurally counter **agentic laziness** (declaring "done" at 35/50), **self-preferential bias** (trusting your own output when verifying), and **goal drift** over many turns.

**Don't over-engineer.** Most coding tasks don't need a panel of reviewers or a fan-out of agents. Reserve Workflows for genuinely complex, high-value work. Fill in the per-project values from the Requirements section before relying on `/ship`.

### Persistent Memory — Two Tiers

Claude Code sessions are ephemeral, so knowledge is carried across them by two complementary mechanisms. The starter uses both rather than reinventing either:

**1. Auto memory (personal, automatic, machine-local).** Claude Code's built-in [auto memory](https://code.claude.com/docs/en/memory) is on by default (v2.1.59+). Claude accumulates build commands, debugging insights, and preferences on its own at `~/.claude/projects/<project>/memory/`, deciding what's worth keeping. It's **machine-local** — it never reaches your teammates and isn't in source control. Nothing to configure; it just works.

**2. Project knowledge (team-shared, curated, committed).** `.claude/rules/project-knowledge.md` is checked into the repo and auto-loads every session, so **every author benefits** — the one thing auto memory can't do. It holds durable, repo-specific facts: architecture decisions, conventions, and gotchas. It's **curated**, not hook-written: when Claude (or you) learns something durable and team-worthy, **promote it** into this file and it ships to the team through a normal PR.

> Put private per-project preferences in a gitignored `CLAUDE.local.md`.

### Focused Commit Strategy

Instead of `git add -A && git commit -m "changes"`, the focused committer:

1. Analyzes all changed files
2. Groups by logical concern (feature + its tests, fix, refactor, etc.)
3. Proposes separate commits with detailed conventional messages
4. Gets approval for each before executing

This produces clean git history that's easy to review and bisect.

### PRD → Tasks → Implementation Pipeline

For non-trivial features, the PRD orchestrator provides structure:

1. **PRD Phase** — Gathers requirements, creates GitHub issue with structured document
2. **Task Phase** — Breaks PRD into parent tasks and sub-tasks, appends to issue
3. **Implementation Phase** — Works through sub-tasks one at a time, commits at parent task boundaries

Checkpoints between each phase prevent runaway implementation.

### Auto-formatting Hook

The PostToolUse hook on `Write|Edit` runs your linter after every file change, keeping code formatted without manual intervention. Customize the command in `settings.json` to match your stack.

### Auto-cleanup Hook

The PostToolUse hook on `git pull` runs the branch cleanup script, removing local branches that have already been merged. This prevents branch accumulation.

## Customization Guide

### 1. AGENTS.md

Replace all `<!-- comment -->` placeholders with your project's:
- Package manager and commands
- Test framework and commands
- Code standards and naming conventions
- Git workflow (base branch, identity, PR process)
- Project terminology

### 2. settings.json

**Hooks** — Update the PostToolUse formatter command:
```json
"command": "bash -c 'filepath=\"$TOOL_INPUT_FILE_PATH\"; case \"$filepath\" in *.ts|*.js) npx eslint --fix \"$filepath\" 2>/dev/null;; esac'"
```

**Permissions** — Add your package manager, tools, and allowed domains:
```json
"allow": [
  "Bash(bun:*)",          // or npm, pnpm, yarn
  "Bash(bunx:*)",         // or npx
  "WebFetch(domain:docs.your-framework.com)"
]
```

**Deny** — Block wrong package managers:
```json
"deny": [
  "Bash(npm:*)",    // if using bun
  "Bash(yarn:*)"
]
```

**Spinner verbs** — Customize the loading messages to your taste.

### 3. Skills

- Edit placeholder commands in testing skills (replace `<test-command>`, `<dev-command>`, etc.)
- Add project-specific skills for workflows you repeat often
- Remove skills you don't need

### 4. Agents

- The `investigator` agent is generic — no edits needed; it adapts to the caller's prompt
- Add agents for reusable subagent roles specific to your project (each runs in its own context window)

### 5. Context Files

Create domain-specific docs in `.claude/context/` for things like:
- API endpoint documentation
- Type mappings between frontend and backend
- Integration guides for third-party services

## Tips

- **Keep AGENTS.md concise** — Claude reads it every session. Long files waste context window.
- **Use rules/ for always-relevant info** — They auto-load without being referenced.
- **Skills for repeatable workflows** — If you do it more than twice, make it a skill.
- **Agents for orchestration** — Multi-phase workflows with checkpoints.
- **Hooks for hygiene** — Formatting, cleanup, memory — things you'd forget manually.
- **Permission deny list** — Block the wrong package manager to prevent accidents.
- **Context files for reference** — Domain docs Claude can read on-demand, not every session.
- **Spinner verbs are fun** — Customize them. It makes the wait enjoyable.
