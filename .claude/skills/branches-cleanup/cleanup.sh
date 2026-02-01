#!/bin/bash
# Cleanup branches that have been merged into the base branch
# Called automatically after git pull via PostToolUse hook
# Customize BASE_BRANCH to match your workflow (develop, main, etc.)

set -e

BASE_BRANCH="${1:-develop}"
PROTECTED_BRANCHES="develop main master"

# Get branches that are merged into base branch
merged_branches=$(git branch --merged "$BASE_BRANCH" 2>/dev/null | grep -v '^\*' | sed 's/^[[:space:]]*//' || true)

if [ -z "$merged_branches" ]; then
    exit 0
fi

cleaned=0

for branch in $merged_branches; do
    # Skip protected branches
    if echo "$PROTECTED_BRANCHES" | grep -qw "$branch"; then
        continue
    fi

    # Check if branch has an associated worktree
    worktree_path=$(git worktree list --porcelain | grep -B1 "branch refs/heads/$branch" | grep "worktree" | cut -d' ' -f2 || true)

    if [ -n "$worktree_path" ] && [ -d "$worktree_path" ]; then
        echo "Removing worktree: $worktree_path"
        git worktree remove "$worktree_path" 2>/dev/null || true
    fi

    # Delete the local branch
    echo "Deleting branch: $branch"
    git branch -d "$branch" 2>/dev/null || true
    cleaned=$((cleaned + 1))
done

if [ $cleaned -gt 0 ]; then
    echo "Cleaned up $cleaned merged branch(es)"
fi
