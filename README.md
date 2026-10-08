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
├── REVIEW.md ────────── Review policy: passes, severity, effort by diff size, exclusions
├── rules/ ───────────── Auto-loaded every session
│   ├── project-knowledge.md    (committed, team-shared memory — decisions, conventions, gotchas)
│   ├── working-approach.md     (match the tool to the task; /goal discipline; model routing)
│   └── minimal-code.md         (YAGNI ladder governing all code output)
├── plans/ ───────────── Committed plan artifacts, one per piece of work in flight
│   ├── README.md               (naming, four required sections, the handoff test)
│   └── archive/                (finished work)
├── agents/ ──────────── Reusable subagents (own context windows)
│   └── investigator.md         (research one thing → report: bug/feature/chore/research/cross-repo)
├── skills/ ──────────── Slash-command workflows
│   ├── autopilot/              (THE ENGINE: plan-refine → implement → verify-fix → ship → review-fix)
│   ├── build-feature/          (front end: intent → tasks → autopilot, behind a hard PR gate)
│   ├── console-smoke/          (real browser over your routes; console errors, 4xx, failed requests)
│   ├── ship/                   (front end: resolve item → plan → vet → /goal → hands to autopilot)
│   ├── focused-committer/      (smart commit grouping)
│   ├── branches-cleanup/       (auto-cleanup merged branches)
│   ├── address-pr-comments/    (resolve PR review threads)
│   ├── browser-debug/          (Chrome DevTools inspection)
│   ├── testing-*/              (test runner, unit, e2e, coverage)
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
| `working-approach.md` | Match the tool to the task (`/autopilot`, `/ship`, `/goal`, `/loop`, Workflows), plus the `/goal` discipline and the model/effort routing ladder for subagents |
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
| Build Feature | `/build-feature [desc \| #issue]` | For a feature large enough to need a task list. Captures the intent interactively (problem, outcome, constraints, non-goals, open questions), generates parent and sub-tasks onto the issue, investigates, then drives `/autopilot --through verify` and holds a hard gate on every expected PR. |
| Console Smoke | `/console-smoke` | Drives a real browser across your highest-traffic routes and collects every console error, page error, failed request and 4xx. Catches what typecheck, lint and unit tests all pass over. |
| Autopilot | `/autopilot [task \| #issue]` | **The execution engine.** Plan-refine loop → implement (fresh subagent) → verify-fix loop → ship → review-fix loop → report. Autonomous by default; `--plan` / `--vetted` / `--ask` / `--through verify` let a front end drive it. |
| Ship | `/ship [task \| #issue \| JIRA-KEY]` | The front end. Resolves the item (GitHub / Jira / freeform, incl. images), branches, investigates, plans, adversarially vets, sets a `/goal`, then hands to `/autopilot`. |
| Focused Committer | `/focused-committer` | Analyzes changes, groups files by logical concern, proposes conventional commit messages, gets approval before committing |
| Branches Cleanup | `/branches-cleanup` | Finds branches merged into the base branch and deletes them locally |
| Address PR Comments | `/address-pr-comments` | Fetches unresolved review threads, proposes fixes, implements approved changes, resolves threads |
| Browser Debug | `/browser-debug` | Connects to browser via MCP tools, checks console errors, captures screenshots, identifies issues |
| Test Runner | `/testing-test-runner` | Executes test suites with proper server management and debugging options |
| Unit Tests | `/testing-unit-tests` | Generates unit tests for components, modules, stores following project patterns |
| E2E Tests | `/testing-e2e-tests` | Creates Playwright E2E tests for user workflows with proper setup |
| Test Coverage | `/testing-test-coverage` | Analyzes coverage, identifies high-impact testing opportunities, tracks progress |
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
| Investigator | Spawned during `/ship`, `/autopilot` or a Workflow | Researches one thing in its own context and reports back — a bug root cause, feature approach, chore scope/risk, research question, or cross-repo trace. Parameterized by the caller's prompt. |

> One parameterized `investigator` replaces the old fleet of five near-identical investigation agents. Diff-review is handled by the built-in `/code-review` (and, for high-value work, an adversarial-verification Workflow) rather than a bespoke verifier agent. See **Requirements** for the per-project values these assume.

## Requirements

Most skills work out of the box, but some depend on external tools, MCP servers, or per-project values. Configure what the skills you plan to use need:

### Per-project values (workflow skills)

`/autopilot`, `/ship` and `verify-diff` are written against generic placeholders. Before relying on them, set the real values (they're called out inline in each SKILL.md):

- **Base branch** — they default to `main`; change to `develop` or your integration branch. `/build-feature` needs the same.
- **Quality-gate commands** — your project's typecheck / lint / test commands (read from `package.json` scripts or your build config). These skills say "run the quality gates"; wire in the concrete commands.
- **Git identity** — assumed already configured (`git config user.name/email`); the skills don't set it.
- **`/goal` support** — `/ship` and `/build-feature` each set a `/goal` (requires Claude Code v2.1.139+). If unavailable, follow the same completion condition manually.
- **`console-smoke` routes** — fill in `ROUTE_SETS` at the top of `.claude/skills/console-smoke/console-smoke.mjs`. It ships with `/` only.
- **Review policy** — `.claude/REVIEW.md` ships with a generic raise-to-high list. Fill in your own high-blast-radius paths: the ones where a small diff can still break everything.

### CLI tools

| Tool | Needed by | Notes |
|------|-----------|-------|
| **GitHub CLI (`gh`)**, authenticated | `/autopilot`, `/ship`, `/build-feature`, `address-pr-comments` | Reads issues, opens PRs, resolves review threads |
| **`@playwright/test`** + Chromium, and `curl` | `console-smoke` | A real browser to drive; curl for the well-known probe (see that skill on why not `fetch`) |
| **`jq`** | The `Write\|Edit` formatter hook in `settings.json` | Hooks get their input as JSON on stdin. Without `jq` the hook reads an empty path and silently does nothing |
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
| **`/autopilot`** | Any bug, feature or chore, delivered unattended | The engine: plan-refine → implement → verify-fix → ship → **review-fix after the PR is open** → report |
| **`/ship`** | Taking a tracker item to a merged PR | Resolves any input (GitHub / Jira / freeform, incl. images), plans, adversarially vets, sets a `/goal`, then hands to `/autopilot` |
| **`/build-feature`** | A feature that needs a task list before it can be planned | Interviews for the intent, writes the issue, generates tasks, then drives `/autopilot --through verify` behind a hard PR gate |
| **`/goal <condition>`** | Any task with a verifiable end state | A fast-model evaluator checks after every turn and keeps Claude going until the condition holds. Write a *measurable* condition (test result, exit code, empty queue) with a turn bound. |
| **`/loop <interval> <cmd>`** | Recurring / monitoring work | Re-runs on a time interval — continuous triage, polling a build, periodic `/techdebt` scans |
| **Dynamic Workflow** | Complex fan-out / verify / audit / migration | Claude composes a harness on the fly: classify-and-act, fan-out-and-synthesize, adversarial verification, loop-until-done. Subagents run in isolated context windows. |

Subagents (like the `investigator` agent) matter because separate context windows structurally counter **agentic laziness** (declaring "done" at 35/50), **self-preferential bias** (trusting your own output when verifying), and **goal drift** over many turns.

**Don't over-engineer.** Most coding tasks don't need a panel of reviewers or a fan-out of agents. Reserve Workflows for genuinely complex, high-value work. Fill in the per-project values from the Requirements section before relying on `/autopilot` or `/ship`.

### One Engine, Thin Front Ends

**Which front end.** `/ship` takes an item that already exists and is small enough to plan in one pass - a bug, a tweak, a well-scoped ticket. `/build-feature` is for work that needs a task list before anyone can plan it, and it starts by *creating* the issue through an interview. If you can already state the acceptance criteria, use `/ship`; if the first honest answer is "it depends what we decide", use `/build-feature`. `/build-feature` is user-invoked only, so Claude will not reach for it on its own.

`/autopilot` owns plan-refine, implement, verify-fix, ship and review-fix. `/ship` owns only what autopilot does not do: resolving a tracker item (including its images), branching, investigating, planning, the adversarial vet, and setting the `/goal`. Then it calls the engine:

```
Skill(skill: 'autopilot', args: '--plan .claude/plans/<file>.md --vetted --ask')
```

This split is worth the second file. When each front end carries its own copy of implement/verify/ship/review, the copies drift, and the step that goes missing first is **the review loop after the PR is open** — so the same work shipped through that front end quietly gets less review than through the engine. One engine means changing the methodology once.

The flags are how a front end says what it has already done:

| Flag | Meaning |
|------|---------|
| `--plan <path>` | The plan and the branch are yours. Skip Phase 1, including the `/goal`. |
| `--vetted` | The plan already survived an adversarial pass. Also skip the plan-refine loop. |
| `--ask` | May raise one genuine scope question. May not ask for a progress checkpoint. |
| `--through verify` | Stop after verification. The caller owns shipping. |

Add your own front end the same way — one that reads a PRD, or one that runs on a schedule — and it inherits the engine for free. An unattended one should also set `disallowed-tools: AskUserQuestion` on itself; the setting is turn-scoped, so it covers the autopilot it dispatches.

### Review Policy and Plan Artifacts

**`.claude/REVIEW.md`** is the single review policy: five passes, four severity levels (Blocker / Major / Minor / Note), the effort level a diff of that size gets, and the standing exclusions. `/code-review`, `/autopilot` and `/ship` all read it instead of each carrying a copy and picking an effort by feel.

Effort is measured in lines of **source** changed, not prose. Counting a 500-line Markdown diff would push every docs change into the most expensive tier for nothing. The one override is a raise-to-high list of high-blast-radius paths — auth, caching, migrations, build config — where a small diff can still break everything. Fill that list in for your repo.

**`.claude/plans/`** holds one committed plan file per piece of work in flight, `<issue#>-<slug>.md`. Committing is the point: a plan in `~/.claude/` is machine-local, so it never reaches a teammate and never gets reviewed — the same failure as keeping team knowledge in auto memory. The file is part of the PR diff, so changes to it are reviewed like code.

Four sections are required — files that change, order of work, risks and constraints, proof — and the bar is the **handoff test**: an engineer who never saw the conversation could implement it from the plan alone. That is not hypothetical. Implementation runs in a fresh subagent with no memory of the planning.

Keep the tracker issue as the **intent** artifact (problem, proposed outcome, affected systems, constraints, non-goals) and the plan as the **spec**. Don't add a third file: the board, the `Closes #N` chain and every automation key on the issue number.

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

### Knowledge That Has to Arrive

Two findings worth knowing before you organise reference docs, both measured rather than assumed:

**Path-scoped rules fire on `Read` and nothing else.** A rule with a `paths:` frontmatter list reaches the model only when a matching file is opened with the `Read` tool. `cat` and `sed` do not trigger it; neither do `Write` and `Edit` ([claude-code#23478](https://github.com/anthropics/claude-code/issues/23478), closed as not planned). Auto permission mode tells the agent to read files with `cat`, `head` and `sed` — so a `paths:` rule is silently absent exactly when you were counting on it. Use it for a nudge you can afford to lose.

**For anything that must actually arrive, use a `kb-*` skill.** A skill's description is always in context, so Claude can reach the knowledge unprompted. Pair the two invocation keys in opposite directions:

```yaml
disable-model-invocation: false   # Claude MUST be able to load this unprompted
user-invocable: false             # not a command — keep it out of the slash list
```

A trap you have to know about to ask for is a trap that already bit you. But nobody types `/kb-caching` to make something happen.

The same shape works as a **router** over a large reference directory: a short skill body saying which file answers which question, with the reference files left where they are. That is the fix for a `.claude/context/` nobody ever loads — and an unreachable doc is a doc nobody corrects.

Details and the checklist for adding one are in `.claude/rules/project-knowledge.md` under **Where the knowledge lives**.

### Intent → Tasks → Implementation

For a feature large enough to need a task list, `/build-feature` is the second front end over the engine:

1. **Intent (interactive).** 2-4 clarifying questions, then a GitHub issue holding problem, proposed outcome, affected systems, **constraints**, non-goals and open questions. The issue *is* the intent artifact - there is no separate intent file to drift from it.
2. **Tasks (autonomous).** Parent tasks and sub-tasks in one pass, appended to the issue, every file to create or modify named.
3. **Implementation.** Investigate, then `Skill(skill: 'autopilot', args: '--plan <path> --ask --through verify')`. It does not reimplement the engine.
4. **Hard gate.** Every PR on the tracking checklist is verified open with `gh pr view` before the run can report success.

Two parts are worth calling out.

**Constraints are the section that earns its keep.** Non-goals say what you will not build; constraints say what the implementation must not *do*, and that is the thing an agent breaks. Each one must be something an implementation could actually violate ("no new runtime dependency", "must not change the public URL shape"), and each lands in the plan file verbatim. A constraint that stops at the issue is one the implementation subagent never reads.

**Open questions are not driven to empty.** An honest "open: whether guests can see this; proceeding as logged-in only" beats a confident wrong requirement, and `--ask` lets autopilot come back mid-run if implementation forces the issue.

The hard gate exists because the most common silent failure of a long autonomous run is reporting success with a PR that was never opened. Nothing else in the run checks for it.

### Auto-formatting Hook

The PostToolUse hook on `Write|Edit` runs your linter after every file change, keeping code formatted without manual intervention. Customize the command in `settings.json` to match your stack.

Note how it reads the file path. A hook gets its input as **JSON on stdin** — there is no `$TOOL_INPUT_FILE_PATH` environment variable, and a hook that reads one does nothing at all, silently:

```sh
f=$(jq -r ".tool_input.file_path // empty")
```

### Hooks as Blocking Gates

A hook that **exits 2** blocks the tool call and hands its stderr back to Claude as text to fix. That makes it the right place for traps nothing else catches: a naming rule the build happily compiles, a dangerous call in the wrong context, a linter your `lint` script does not cover. Typecheck, lint and the build all pass on those, so a gate is the only thing that stops them.

Write one when all three hold: the mistake is silent, it is cheap to detect from the file path or contents, and a false positive is easy to recognise. Blank out comments and string literals before scanning contents, or the gate fires on its own documentation.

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
"command": "bash -c 'f=$(jq -r \".tool_input.file_path // empty\"); case \"$f\" in *.ts|*.js) npx eslint --fix \"$f\" 2>/dev/null;; esac'"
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
