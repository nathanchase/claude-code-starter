# Flow log template (Phase 7)

Print this at completion, and truncated at the failure point when bailing out.

```
==============================================
  AUTOPILOT COMPLETE
==============================================

Work:     "[original description]"
Issue:    [#N — title, or "N/A — ad-hoc"]
Category: [bug-fix | feature | chore]
Branch:   [BRANCH_NAME]
PR:       #[PR_NUMBER] — [PR_URL]

-- Investigation ----------------------------
  Agent(s): [which agents and lenses ran]
  Findings: [summary]

-- Plan-refine loop (N/5 iterations) --------
  [Per iteration: verdict, issues addressed]

-- Implementation ---------------------------
  Files created: N
  Files modified: N
  [file list]

-- Verify-fix (N/3 iterations) --------------
  [Per iteration: gate results, fixes applied]

-- Ship -------------------------------------
  Commit(s): <hash> "<message>"
  PR: #<number> — <url>

-- Review-fix loop (N/5 iterations) ---------
  [Per iteration: threads found, fixes applied]

-- PR refinement ----------------------------
  Title: "<final title>"

-- Remaining suggestions (non-blocking) -----
  [Anything not addressed, and why]

-- Subagent budget --------------------------
  Total launches: N/25

==============================================
```
