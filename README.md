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
# 3. Edit .claude/rules/developer-context.md — add your info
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
│   ├── memory-maintenance.md   (protocol for maintaining context)
│   └── developer-context.md    (persistent memory across sessions)
├── agents/ ──────────── Multi-step workflow orchestration
│   ├── verify-app.md           (type check → lint → dev server → visual)
│   └── prd-orchestrator.md     (idea → PRD → tasks → implementation)
├── skills/ ──────────── Slash-command workflows
│   ├── focused-committer/      (smart commit grouping)
│   ├── worktree-workflow/      (isolated feature development)
│   ├── branches-cleanup/       (auto-cleanup merged branches)
│   ├── address-pr-comments/    (resolve PR review threads)
│   ├── browser-debug/          (Chrome DevTools inspection)
│   └── testing/                (test runner, unit, e2e, coverage)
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
| `memory-maintenance.md` | Protocol for when and how to update developer-context.md |
| `developer-context.md` | Persistent memory: decisions, patterns, pitfalls, session log |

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
model: sonnet    # sonnet, opus, or haiku
color: green     # optional terminal color
---
```

### Hooks (Automation)

Hooks in `settings.json` trigger actions automatically:

| Hook | Event | Action |
|------|-------|--------|
| `Stop` | Session ends | Updates developer-context.md with session learnings |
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
| Focused Committer | `/focused-committer` | Analyzes changes, groups files by logical concern, proposes conventional commit messages, gets approval before committing |
| Worktree Workflow | `/worktree-workflow` | Creates git worktrees for isolated feature development, tracks PR status, cleans up after merge |
| Branches Cleanup | `/branches-cleanup` | Finds branches merged into base branch, removes associated worktrees, deletes local branches |
| Address PR Comments | `/address-pr-comments` | Fetches unresolved review threads, proposes fixes, implements approved changes, resolves threads |
| Browser Debug | `/browser-debug` | Connects to browser via MCP tools, checks console errors, captures screenshots, identifies issues |
| Test Runner | `/testing:test-runner` | Executes test suites with proper server management and debugging options |
| Unit Tests | `/testing:unit-tests` | Generates unit tests for components, modules, stores following project patterns |
| E2E Tests | `/testing:e2e-tests` | Creates Playwright E2E tests for user workflows with proper setup |
| Test Coverage | `/testing:test-coverage` | Analyzes coverage, identifies high-impact testing opportunities, tracks progress |

## Agents Reference

| Agent | Trigger | Description |
|-------|---------|-------------|
| Verify App | After changes | Runs type check → lint → dev server → visual verification in sequence, stops on first failure |
| PRD Orchestrator | "Let's build [feature]" | Guides complete feature development: PRD creation → task generation → step-by-step implementation with checkpoints |

## Methodologies

### Persistent Memory (developer-context.md)

Claude Code sessions are ephemeral — context is lost between sessions. The memory maintenance system solves this:

1. **Rules auto-load** `developer-context.md` every session
2. **Stop hook** triggers an agent to update it when the session ends
3. **Sections track**: developer preferences, current focus, decisions, patterns, pitfalls, session log
4. **Protocol** in `memory-maintenance.md` defines when to update vs. skip

This creates a living document that gives Claude continuity across sessions without manual effort.

### Worktree-Based Development

Instead of switching branches in the main repo (which disrupts the dev server, editor state, and node_modules), worktrees create isolated copies:

```
/project/              ← main repo on develop
/project-auth-feature/ ← worktree for feature/auth
/project-fix-login/    ← worktree for fix/login
```

The workflow:
1. Plan is approved → `/worktree-workflow` creates branch + worktree
2. All implementation happens in the worktree
3. PR is created from the worktree
4. After merge → worktree and branch are cleaned up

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

- Update `verify-app.md` with your actual build/lint/dev commands
- Add agents for complex workflows specific to your project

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
