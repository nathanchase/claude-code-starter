# PR review plumbing (Phase 6)

Exact `gh api graphql` commands for the review-fix loop.

## Fetch unresolved review threads

```bash
gh api graphql -f query='
query($owner: String!, $repo: String!, $pr: Int!) {
  repository(owner: $owner, name: $repo) {
    pullRequest(number: $pr) {
      reviewThreads(first: 50) {
        nodes {
          id
          isResolved
          path
          line
          comments(first: 10) {
            nodes {
              id
              body
              author { login }
            }
          }
        }
      }
    }
  }
}' -f owner="$OWNER" -f repo="$REPO" -F pr="$PR_NUMBER"
```

Filter the result to `isResolved: false`.

Assign `$OWNER` and `$REPO` first, or the query sends two empty strings and
`repository` comes back null:

```bash
OWNER=$(gh repo view --json owner --jq .owner.login)
REPO=$(gh repo view --json name --jq .name)
```

## Resolve actionable threads (after the fixes are pushed)

```bash
gh api graphql -f query='
mutation {
  t1: resolveReviewThread(input: {threadId: "THREAD_ID"}) { thread { isResolved } }
}'
```

Batch several threads by adding `t2:`, `t3:` aliases, each with its own thread
id.

Resolve only the threads you actually addressed. A human's question with your
reply on it stays open until they close it.

## Review-fix commit

```bash
git add <specific-files>
git commit -m "$(cat <<'EOF'
fix: address review findings

- Summary of changes
EOF
)"
git push origin "$BRANCH_NAME"
```

Keep review fixes in their own commit, separate from the feature commit. A
reviewer coming back to the PR can then read just what changed since they
looked.
