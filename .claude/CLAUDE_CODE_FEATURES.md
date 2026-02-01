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
| **focused-committer** | `/focused-committer` | Smart commit grouping with conventional messages |
| **worktree-workflow** | `/worktree-workflow` | Git worktree management for isolated development |
| **branches-cleanup** | `/branches-cleanup` | Auto-cleanup of merged branches |
| **address-pr-comments** | `/address-pr-comments` | Resolve PR review comments systematically |
| **browser-debug** | `/browser-debug` | Browser inspection via MCP tools |
| **testing:test-runner** | `/testing:test-runner` | Execute test suites |
| **testing:unit-tests** | `/testing:unit-tests` | Generate unit tests |
| **testing:e2e-tests** | `/testing:e2e-tests` | Generate E2E tests |
| **testing:test-coverage** | `/testing:test-coverage` | Coverage analysis and expansion |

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

Agents handle complex multi-phase workflows. They're defined in `.claude/agents/`.

### Included Agents

| Agent | Trigger | Purpose |
|-------|---------|---------|
| **verify-app** | After making changes | Type check, lint, dev server, visual verification |
| **prd-orchestrator** | "Let's build [feature]" | Full PRD → tasks → implementation workflow |

### Creating Your Own Agents

```markdown
---
name: my-agent
description: What this agent orchestrates
model: sonnet
---

# My Agent

Multi-step workflow instructions...
```

Agent frontmatter options:
- `name` - Agent identifier
- `description` - When to trigger this agent
- `model` - Which model to use (sonnet, opus, haiku)
- `color` - Optional terminal color

## Rules

Files in `.claude/rules/` are automatically loaded at the start of every session. Use them for:

- **Memory maintenance** - Protocol for updating developer context
- **Developer context** - Persistent memory across sessions
- **Framework-specific rules** - Hydration prevention, API patterns, etc.

## Hooks

Hooks in `settings.json` automate actions in response to events:

### Stop Hook (Session End)
Runs when a Claude session ends. Used to auto-update developer-context.md.

### PostToolUse Hooks
Run after specific tool invocations:
- **After `git pull`** - Auto-cleanup merged branches
- **After `Write|Edit`** - Auto-format changed files with linter

## Usage Patterns

### New Feature Development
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
