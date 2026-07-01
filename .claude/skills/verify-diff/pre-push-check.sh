#!/bin/bash
# Pre-push verification: runs tests and typecheck, blocks push on failure.
# Called by a PreToolUse hook on `git push`.
#
# Edit TEST_CMD and TYPECHECK_CMD to match your project's scripts
# (e.g. "npm test", "pnpm typecheck", "bun run vitest run").

set -e

TEST_CMD="${TEST_CMD:-npm test}"
TYPECHECK_CMD="${TYPECHECK_CMD:-npm run typecheck}"

echo "🔍 Running pre-push verification..."

# Run tests
echo "Running tests: $TEST_CMD"
if ! eval "$TEST_CMD" 2>&1; then
  echo "❌ Tests failed — push blocked."
  exit 2
fi

# Run typecheck
echo "Running typecheck: $TYPECHECK_CMD"
if ! eval "$TYPECHECK_CMD" 2>&1; then
  echo "❌ Type errors found — push blocked."
  exit 2
fi

echo "✅ All checks passed — push allowed."
exit 0
