# Review policy

The one place that says what a review covers, how hard it looks, and what it
must not report. `/code-review`, `/autopilot`'s verify-fix loop (Phase 4) and its
review-fix loop (Phase 6) all read this, instead of each carrying their own copy
and picking an effort level by feel. Any front end you add reads it too.

> **Set two things before you rely on this.** Your base branch (`main` below)
> and the raise-to-high list at the end of the Effort section. Everything else
> is project-agnostic.

## Passes

Run every pass on every diff. Report findings from all of them in one list,
most severe first.

1. **Correctness.** Wrong logic, unhandled input, off-by-one, a branch that
   cannot be reached, a promise nobody awaits. A finding here needs a concrete
   failing input.
2. **Security and data safety.** Auth and session handling, per-user data
   inside a shared cache, PII in logs or scratch files, an open redirect, a
   secret in a committed file.
3. **Repo conventions.** The traps nothing else catches. `AGENTS.md` and the
   `kb-*` skills own these; load the one the diff touches rather than guessing.
4. **Reuse and simplification.** A helper that already exists a few files over,
   an abstraction with one implementation, a dependency added for five lines.
   `.claude/rules/minimal-code.md` is the standard.
5. **States.** Async UI needs loading, error and empty states, not just the
   happy path. Silent failures are findings, not style.

## Severity

| Level | Meaning | What happens |
|---|---|---|
| **Blocker** | Data loss, auth or session breakage, a leak, or a user-visible break on a main path | Ship stops. Fix before the PR opens. |
| **Major** | Wrong behaviour on a real input, a missing error or empty state, a silent failure | Fix before merge. |
| **Minor** | Duplication, naming, a test worth adding | Fix if it is cheap. Otherwise file an issue and say so. |
| **Note** | Context a reviewer should have, no action | Record only. Never blocks. |

Autonomous runs fix Blocker and Major themselves, and file Minor as an issue
rather than growing the diff.

## Effort

Measured in **lines of code** changed: non-test source files only. Prose does
not count. A 500-line Markdown diff is not a `max`-effort review, and counting
it would push every docs change into the most expensive tier for nothing.

**Measure the diff you are actually reviewing.** Before the work is committed,
`main...HEAD` sees nothing and every diff scores 0, which lands in the cheapest
tier. Use the form that matches where the change is:

```bash
# Substitute your own source extensions and base branch.
SRC=(-- '*.ts' '*.js' '*.mjs' '*.sh' '*.yml' '*.json')

git diff --stat HEAD "${SRC[@]}" | tail -1              # uncommitted (pre-ship review)
git diff --stat main...HEAD "${SRC[@]}" | tail -1       # committed  (PR review)
```

| Diff size | Effort |
|---|---|
| 50 or fewer | medium |
| 51 to 300 | high |
| more than 300 | max |

`low` is never allowed, at any size. That floor comes from
`.claude/rules/working-approach.md` and applies to every subagent too.

**Raise to at least `high` regardless of size** when the diff touches one of
your project's high-blast-radius paths. Fill this list in for your repo; the
shape is "a small diff here can still break everything":

- auth, sessions, or permission checks
- anything cached or shared between users
- the error-handling path
- dependency manifests and lockfiles, build and framework config
- a database migration, or anything that writes to a live datastore

## What a finding must contain

Three things, or it is not a finding:

1. `file:line`.
2. The input or state that triggers it.
3. What goes wrong as a result.

"This could be cleaner" without those three is a Note at best. Say the failing
case or drop it.

## Standing exclusions

Do not report these. They are known, deliberate, or owned elsewhere. Add your
own as you find them; an exclusion list nobody maintains grows noise back.

- **Known pre-existing gate failures** listed in
  `.claude/rules/project-knowledge.md`. Fix them opportunistically when the
  diff already touches the file. Never block an unrelated PR on one.
- **Generated and vendored paths**: build output, `node_modules/**`, patches,
  lockfiles.
- **Anything a linter owns.** The linter and formatter decide formatting,
  import order and property order. A review that repeats them wastes the pass.
- **Missing tests on trivial one-liners.** `minimal-code.md` says a one-liner
  needs no test. Non-trivial logic still needs one runnable check.
- **Test verbosity.** A long test that reads clearly is fine.

## Where the output goes

- Interactive run: report findings and stop. The user decides what to fix.
- Autonomous run: fix Blocker and Major, commit the fixes separately from the
  feature commit, file Minor as issues, then re-review once at `medium`.
- `--comment`: one inline PR comment per finding, severity first.

One pass with no new Blocker or Major exits an autonomous review-fix loop. The
hard cap is 5 iterations, and the engine bails there.

Three iterations that each still turn up a Blocker or Major is the signal to
stop and hand back before the cap. Finding the same class of problem three times
means the approach is wrong, not that the loop needs another turn.
