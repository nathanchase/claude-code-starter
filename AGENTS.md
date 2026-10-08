# Project Development Guide

<!-- This is the single source of truth for your project's coding standards,
     tooling, and conventions. Claude Code reads this file at the start of
     every session via CLAUDE.md's @AGENTS.md reference. -->

## Essential Tooling

**Package Manager**: <!-- e.g., Bun, pnpm, npm -->
- Commands: `<install-command>`, `<run-command>`
- Executors: `<executor>` <!-- e.g., bunx, npx -->

**Testing**: <!-- e.g., Vitest (unit) + Playwright (e2e) -->
- Unit: `<unit-test-command>`
- E2E: `<e2e-test-command>`
- Type check: `<typecheck-command>`

**Dev Server**: Check before starting
- Verify: `lsof -ti:<port>`
- Don't start duplicates if already running

## Code Standards

### Language & Framework
<!-- Define your language, framework version, and patterns here -->
- <!-- e.g., Vue 3 Composition API with `<script setup>` + TypeScript -->
- <!-- e.g., Auto-imports: No manual imports for common utilities -->
- <!-- e.g., Modern JS: Optional chaining, nullish coalescing, ES6+ features -->

### Component/Module Guidelines
<!-- Define how components or modules should be structured -->
- <!-- e.g., Inline types in `defineProps<{}>()` -->
- <!-- e.g., Semantic HTML with single named classes -->

### File Organization
```
<!-- Define your project's directory structure -->
/src/components/     → <!-- naming convention -->
/src/composables/    → <!-- naming convention -->
/src/pages/          → <!-- naming convention -->
/shared/types/       → <!-- naming convention -->
```

### Documentation
- JSDoc block comments for complex logic
- Explain "why" not "what"
- Top-level functions use `function` keyword

## Git Workflow

**Required Process:**
1. Branch from `<base-branch>`: `git checkout <base-branch> && git pull && git checkout -b <type>/name`
2. Configure identity:
   ```bash
   git config user.name "<Your Name>"
   git config user.email "<your@email.com>"
   ```
3. Make changes and commit
4. Push and create PR: `gh pr create --base <base-branch> --title "..." --body "..."`

**Branch naming:**
- `feature/description` - New features
- `fix/description` - Bug fixes
- `chore/description` - Maintenance

**Critical:**
- Always target `<base-branch>` branch
- Never merge or delete branches (human review)
- Clear, descriptive commit messages
- Commit and push after successful sessions
- Submit PR for review

**Pre-commit validation:**
```bash
<test-command> && <lint-command>
```

**PR body template:**
```markdown
## Summary
- Bullet points of changes

## Test Plan
- [ ] Unit tests pass
- [ ] E2E smoke tests pass
- [ ] Manual verification steps
```

## Git Commit Guidelines

### Commit Scope
- Make small, focused commits where all changed files contribute to a single logical change
- Never bundle unrelated changes in the same commit
- When in doubt, prefer smaller commits over larger ones

### Commit Messages
Use this format:
```
<type>(<scope>): <short summary>

<detailed explanation of what changed and why>

- Bullet points for specific changes if needed
- Reference issue numbers when applicable
```

Types: feat, fix, refactor, docs, style, test, chore

## Terminology

<!-- Define project-specific terminology here so Claude uses the right words -->
<!-- Example:
**Rankings, NOT Ratings**
- The app doesn't use star ratings
- **Position** = rank in personal list
- **Score** = normalized score for comparison
-->

## Subagent Usage

**When to use Task tool:**

### Explore Agent (Codebase Understanding)
Use for broad investigation, not needle searches:
```
"Where are errors from the client handled?"
"What is the codebase structure?"
"How does authentication work across components?"
```

**Don't use for:** "Find the calculateTotal function" (use Grep instead)

### General-Purpose Agent (Complex Multi-Step)
Use for tasks requiring multiple rounds of search/analysis:
```
"Analyze the algorithm and suggest optimizations"
"Find all API integration points and document them"
"Investigate performance bottlenecks"
```

## Error Monitoring

<!-- Configure your error monitoring integration -->
<!-- Example:
- Use **Sentry** tools for error investigation
- **Debugging workflow**: Check errors first → analyze stacktrace → fix → verify
-->

## External Integrations & Skill Requirements

<!-- Declare the tools/MCP servers/credentials the bundled skills rely on, so
     Claude knows what's available. See README "Requirements" for the full list.
     Delete rows you don't use. -->

<!-- Example:
- **Base branch:** `main` (autopilot / ship / verify-diff target this)
- **Quality gates:** `<typecheck-command>`, `<lint-command>`, `<test-command>`
- **/goal:** available (Claude Code v2.1.139+) — /ship sets the goal the run works toward
- **GitHub CLI:** `gh` authenticated — required by /autopilot, /ship (GitHub items), address-pr-comments
- **Chrome DevTools MCP:** connected — required by browser-debug, performance-audit
- **Atlassian MCP + env vars:** required by jira-attachments and /ship (Jira items)
  (`ATLASSIAN_EMAIL`, `ATLASSIAN_API_TOKEN`, `ATLASSIAN_SITE` in shell profile)
-->

## Configuration Reference

These ship with the starter and are not placeholders:

- **Review policy:** `.claude/REVIEW.md` — passes, severity levels, effort by lines of code changed, standing exclusions. Read it before any `/code-review`; never pick an effort level by feel.
- **Plan artifacts:** `.claude/plans/` — `<issue#>-<slug>.md`, committed with the work, archived on merge. Rules in `.claude/plans/README.md`.
- **Rules loaded every session:** `.claude/rules/` — project knowledge, working approach, minimal code.
- **Hooks:** `.claude/settings.json`. A hook that exits 2 blocks the call and hands its stderr back as text to fix.

<!-- Then point to your own key config files -->
<!-- Example:
- Framework config: `.config/nuxt.ts`
- CSS variables: `src/assets/styles/globals.css`
-->
