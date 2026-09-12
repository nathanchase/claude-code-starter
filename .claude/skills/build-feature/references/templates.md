# Build Feature templates

## Plan file skeleton (Phase 3)

Write this to `.claude/plans/<issue#>-<kebab-slug>.md`. It combines what
`.claude/plans/README.md` requires, the two sections `/autopilot` reads, and the
PR tracking checklist this skill owns.

**Leave the Implementation Plan subsections empty.** Autopilot's plan-refine loop
fills them in during Phase 4. Writing them here and then passing `--vetted` is
how a plan ships unvetted.

````markdown
# Plan: [Feature name]

## Issue
[#N — feature title]

## Tracker
[N/A]

## Category
feature

## Investigation findings
[Summary from the Phase 3 agents: the 2-3 features this mirrors, the patterns to
reuse, and the second-repo verdict.]

## PR Tracking Checklist
- [ ] Main repo: `feature/<slug>` — PR #___ ___
- [ ] Second repo: `feature/<slug>` — PR #___ ___   <!-- delete this line unless SECOND_REPO is true -->

## Implementation Plan

<!-- Autopilot fills these four in. Do not pre-fill them. -->
<!-- When SECOND_REPO is true, split each into per-repo subsections and say in
     the file which one autopilot implements. Autopilot is single-repo and reads
     nothing but this file. -->

### Files that change

### Order of work

### Risks and constraints
<!-- Every constraint the issue named, verbatim. Non-negotiable: a constraint
     that stops at the issue is one the implementation subagent never reads. -->

### Proof
````

## Issue completion comment (Phase 8)

```bash
gh issue comment "$ISSUE_NUMBER" --body "$(cat <<'EOF'
Shipped.

- PR: #<PR_NUMBER> — <PR_URL>
[If a second repo:] - Second repo PR: <SECOND_PR_URL>

Gates passed: typecheck, lint, tests.
Review-fix loop exited with no Blocker or Major finding.
EOF
)"
```

## Flow log (Phase 8)

```
==============================================
  BUILD FEATURE COMPLETE
==============================================

Feature:  "[name]"
Issue:    #[N] — [title]
Branch:   [FEATURE_BRANCH]
Second repo: [yes / no]

-- Phase 1: Intent ---------------------------
  Questions asked: N
  Constraints captured: N
  Open questions carried forward: N

-- Phase 2: Tasks ----------------------------
  Parent tasks: N   Sub-tasks: N
  Relevant files listed: N

-- Phase 3: Investigation --------------------
  Lenses run: [which]
  SECOND_REPO: [true/false]

-- Phase 4: Autopilot (--through verify) -----
  Plan-refine iterations: N/5
  Files created: N   modified: N
  Verify-fix iterations: N/3
  Findings autopilot chose not to fix: [list, or none]

-- Phase 5: Second repo ----------------------
  [Skipped, or: files changed, build/test result]

-- Phase 6: Ship (HARD GATE) -----------------
  PR Tracking Checklist — ALL VERIFIED:
    [x] #N — <url>  (state: OPEN)

-- Phase 7: Review-fix (N/5 iterations) ------
  [Per iteration: threads found, findings fixed]

-- Phase 8: Report ---------------------------
  Issue commented, PR description refined.

-- Subagent budget ---------------------------
  Total launches: N/30   (autopilot counted as 1)

==============================================
```
