#!/bin/bash
# Show worktree status with PR merge information
# Usage: ./status.sh [--cleanup]

set -e

PROTECTED_BRANCHES="develop main master"
CLEANUP_MODE=false

if [ "$1" = "--cleanup" ]; then
    CLEANUP_MODE=true
fi

echo "=== Git Worktrees ==="
echo ""

# Get worktree list
git worktree list --porcelain | while read -r line; do
    if [[ "$line" == worktree* ]]; then
        worktree_path="${line#worktree }"
    elif [[ "$line" == branch* ]]; then
        branch_ref="${line#branch }"
        branch_name="${branch_ref#refs/heads/}"

        # Skip protected branches
        if echo "$PROTECTED_BRANCHES" | grep -qw "$branch_name"; then
            echo "  $worktree_path"
            echo "    Branch: $branch_name (protected)"
            echo ""
            continue
        fi

        echo "  $worktree_path"
        echo "    Branch: $branch_name"

        # Check PR status via GitHub CLI
        if command -v gh &> /dev/null; then
            pr_info=$(gh pr view "$branch_name" --json state,number,url 2>/dev/null || echo '{"state":"NO_PR"}')
            pr_state=$(echo "$pr_info" | grep -o '"state":"[^"]*"' | cut -d'"' -f4)
            pr_number=$(echo "$pr_info" | grep -o '"number":[0-9]*' | cut -d':' -f2)
            pr_url=$(echo "$pr_info" | grep -o '"url":"[^"]*"' | cut -d'"' -f4)

            case "$pr_state" in
                "MERGED")
                    echo "    PR: #$pr_number MERGED"
                    if [ "$CLEANUP_MODE" = true ]; then
                        echo "    -> Cleaning up..."
                        git worktree remove "$worktree_path" 2>/dev/null || true
                        git branch -D "$branch_name" 2>/dev/null || true
                        echo "    -> Removed"
                    else
                        echo "    -> Ready for cleanup (run with --cleanup)"
                    fi
                    ;;
                "OPEN")
                    echo "    PR: #$pr_number OPEN - $pr_url"
                    ;;
                "CLOSED")
                    echo "    PR: #$pr_number CLOSED (not merged)"
                    ;;
                "NO_PR")
                    echo "    PR: None found"
                    ;;
            esac
        else
            echo "    PR: (gh CLI not available)"
        fi
        echo ""
    fi
done

echo "=== Summary ==="
echo "Total worktrees: $(git worktree list | wc -l)"
