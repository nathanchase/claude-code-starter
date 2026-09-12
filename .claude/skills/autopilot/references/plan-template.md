# Plan file template (Phase 2)

Write the plan to `.claude/plans/<issue#>-<kebab-slug>.md`, or
`draft-<kebab-slug>.md` when there is no issue, in exactly this shape. The four
sections under Implementation Plan are the ones `.claude/plans/README.md`
requires.

````markdown
# Plan: [Short description]

## Issue
[#N — issue title, or "N/A — ad-hoc"]

A **GitHub issue number**, because Phase 5a writes `Closes #N` and Phase 5c runs
`gh issue comment`, both of which need a number.

## Tracker
[Jira key, URL, or "N/A"]

Anything that is not a GitHub issue goes here instead. Autopilot never passes
this to `gh`; the front end that resolved the item owns linking back to it.

## Category
[bug-fix | feature | chore]

## Investigation findings
[Summary from the Phase 1c agents]

## Implementation Plan

### Files that change
Exact paths to create or modify, per repo if the work is cross-repo. The
expected final diff.

### Order of work
The steps in the order they must happen, with the code pattern each one mirrors.
Cite files, not "follow the existing pattern".

### Risks and constraints
What could break, which callers share the code being touched, what must not
change. Every constraint the issue names lands here verbatim.

### Proof
The command, test name or measurement that says this is done.
````

The plan MUST be self-contained. An implementation subagent with no other
context reads only this file.

## Sections a caller added

**Keep any section that is already in the file and is not listed above.** The
shape here is the minimum, not a whitelist, and the plan-refine loop updates the
plan in place rather than replacing it.

A front end may park state in the plan file precisely because it survives
subagent context boundaries. `/build-feature` keeps a `## PR Tracking Checklist`
there and iterates over it in its hard gate, which is the only check that a PR
was actually opened. Rewriting the file to this template alone deletes that
checklist, the gate then iterates nothing, and a missing PR passes.
