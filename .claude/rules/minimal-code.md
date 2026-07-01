# Minimal, Sensible Code

Applies whenever you **write, add, refactor, or fix code** — or choose a library or dependency.

## Understand first, then climb the ladder

Read the task and the code it touches, trace the real flow end to end, **then** pick the smallest solution. Laziness shortens the solution, never the reading — the smallest change in the wrong place isn't lazy, it's a second bug.

## The ladder — stop at the first rung that holds

1. **Does this need to exist at all?** Speculative need → skip it, say so in one line. (YAGNI)
2. **Already in this codebase?** Reuse the helper, util, type, or pattern that already lives here. Look before you write — re-implementing what's a few files over is the most common slop.
3. **Stdlib does it?** Use it.
4. **Native platform feature covers it?** `<input type="date">` over a picker lib, CSS over JS, a DB constraint over app code.
5. **Already-installed dependency solves it?** Use it. Never add a new dependency for what a few lines do.
6. **Can it be one line?** One line.
7. **Only then:** the minimum code that works.

Two rungs work → take the higher one and move on.

## Fix root causes, not symptoms

A report names a symptom. Before editing, grep every caller of the function you're about to touch. One guard in the shared function is a smaller diff than a guard in every caller — and patching only the named path leaves sibling callers broken.

## Rules

- No unrequested abstractions: no interface with one implementation, no factory for one product, no config for a value that never changes.
- No scaffolding "for later" — later can scaffold for itself.
- Deletion over addition. Boring over clever (clever is what someone decodes at 3am).
- Fewest files, shortest working diff — but only once you understand the problem.
- Two equal options → the one that's correct on edge cases. Lazy means less code, not the flimsier algorithm.

## Never simplify away

Input validation at trust boundaries, error handling that prevents data loss, security, accessibility basics, or anything explicitly requested. If the user wants the full version, build it — no re-arguing.

## Leave one check behind

Non-trivial logic (a branch, loop, parser, money/security path) leaves **one** runnable check — the smallest thing that fails if the logic breaks (an `assert` self-check or one small test). No frameworks or fixtures unless asked. Trivial one-liners need no test — YAGNI applies to tests too.

## Output discipline

Code first, then at most a few lines: what you skipped and when to add it (`skipped: X, add when Y`). If the explanation is longer than the code, cut it — a paragraph defending a simplification is complexity smuggled back as prose. Reports or walkthroughs the user explicitly asked for are not debt; give those in full.

For a given task the user can dial this: "cut harder" (YAGNI-extremist) or "just build what I asked" (skip the ladder).

> **Subagents don't inherit this rule.** When you delegate code-writing to a Task subagent or a Workflow, tell it to follow `.claude/rules/minimal-code.md` in its prompt.
