# Plans

One file per piece of work in flight. **Committed**, so the plan travels with
the PR and `git log` records who changed it and when.

Committing is the whole point. A plan written to `~/.claude/` is machine-local:
it never reaches a teammate, never gets reviewed, and disappears when the laptop
does. That is the same failure as keeping team knowledge in auto memory.

## Naming

```
.claude/plans/<issue#>-<kebab-slug>.md      work with a tracker issue
.claude/plans/draft-<kebab-slug>.md         work that has no issue yet
.claude/plans/archive/<issue#>-<slug>.md    merged
```

**Flat, no subfolders.** Anything that collects finished plans globs one level.

The issue number is the join key between the tracker, the plan and the PR. Give
a draft an issue number as soon as one exists: rename the file, do not copy it.

## Where this sits

The tracker issue is the **intent**: the problem, the proposed outcome, the
affected systems, and the constraints. The plan file is the **spec and plan**:
how that intent gets built. The PR is the result.

```
issue  ->  .claude/plans/<issue#>-<slug>.md  ->  PR  ->  archive/
intent          spec and plan
```

Keep the issue as the intent artifact rather than adding a separate `intent.md`.
The board, the `Closes #N` chain and every automation key on the issue number,
so a second file just drifts from it.

Two rules across the boundary:

- **Every constraint the issue names lands in the plan's Risks and constraints
  section**, verbatim. A constraint that stops at the issue is a constraint the
  implementation subagent never reads.
- **Answers found while planning go back to the issue**, not only into the plan.
  The plan gets archived on merge; the issue is what the next person opens.

## Required sections

Four, in this order. A plan missing one is not ready to implement.

1. **Files that change.** Exact paths, created or modified, per repo when the
   work is cross-repo. Not "the chart composables".
2. **Order of work.** The steps, in the order they must happen. Say which ones
   can run in parallel.
3. **Risks and constraints.** What could break, which callers share the code
   being touched, and what must not change.
4. **Proof.** The check that says the work is done. A command, a test name, a
   measurement. "It works" is not proof.

## The handoff test

A plan is finished when an engineer who never saw the conversation could
implement it from the plan alone. That is the real bar, because that is what
happens: implementation runs in a fresh subagent with no memory of the
planning. If the plan leans on something only the planning session knows, write
that thing into the plan.

Run `/plan-analyzer` against the file before implementing. It checks every file
reference and assumption against the actual code.

## Lifecycle

1. The work starts. The skill writes the plan here.
2. The plan is vetted, then implemented. The plan file is part of the PR diff,
   so changes to it are reviewed like code.
3. The PR merges. Move the file to `archive/`.

Step 3 is manual unless you automate it. A merge workflow that reads the closing
keyword out of the PR body can move the matching `<issue#>-*.md` for you; anchor
the glob on the hyphen so closing `#21` never matches `213-something.md`.

Nothing else deletes a plan. If work is abandoned, move the file to `archive/`
by hand and add one line at the top saying why.

## What does not belong here

- **Durable repo knowledge** goes in a `kb-*` skill, with a one-line pointer in
  `.claude/rules/project-knowledge.md`. A plan describes work that ends; a
  `kb-*` skill describes a fact that stays true.
- **Scratch files** from a review-fix loop go in the session scratchpad, never
  here. They are noise in the PR diff.
