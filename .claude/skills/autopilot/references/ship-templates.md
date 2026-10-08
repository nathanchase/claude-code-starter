# Ship templates (Phases 5 and 7)

Substitute your base branch for `main` throughout.

## Commit message (Phase 5a)

```bash
git add <specific-files>
git commit -m "$(cat <<'EOF'
<type>(<scope>): <short summary>

<what changed and why>

- Specific changes
[If ISSUE_NUMBER:] Closes #<ISSUE_NUMBER>
EOF
)"
git push -u origin "$BRANCH_NAME"
```

Never `git add -A`. Someone may be editing in their own editor while this runs,
and a blanket add sweeps their work into your commit.

## PR creation (Phase 5b)

```bash
gh pr create --base main --title "<title>" --body "$(cat <<'EOF'
## Summary
- Bullet points of changes

[If ISSUE_NUMBER:]
## Related
- Issue: #<ISSUE_NUMBER>

## Test Plan
- [ ] Unit tests pass
- [ ] Type check passes
- [ ] Lint passes
- [ ] Manual verification steps
EOF
)"
```

## Final PR description (Phase 7)

```bash
gh pr edit "$PR_NUMBER" --title "<refined-title>" --body "$(cat <<'EOF'
## Summary
[Final summary reflecting every change, including the review fixes]

## What changed
[Detailed list]

[If ISSUE_NUMBER:]
## Related
- Issue: #<ISSUE_NUMBER>

## Test Plan
- [x] Unit tests pass
- [x] Type check passes
- [x] Lint passes
- [ ] Manual verification steps
EOF
)"
```

**If `gh pr edit` reports a Projects error and leaves the body unchanged**, the
repo is on Projects classic, whose GraphQL fields are deprecated. `gh pr edit`
fails silently there: it exits without an obvious error and nothing is written.
Use the REST endpoint instead, and check the body afterwards:

```bash
gh api -X PATCH "repos/<owner>/<repo>/pulls/$PR_NUMBER" \
  -f title="<refined-title>" -f body="<body>"
```
