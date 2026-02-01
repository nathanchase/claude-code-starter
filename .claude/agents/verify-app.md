---
name: verify-app
description: Verify the app type-checks, lints, and renders correctly after changes
model: sonnet
---

Verify the app works after changes. Run steps in order, stop and report on first failure:

1. **Type check**: `<typecheck-command>`
2. **Lint**: `<lint-command>`
3. **Dev server**: Check if running on the expected port (`lsof -ti:<port>`). If not, start it and wait for it to be ready.
4. **Visual verification** (optional): Use browser automation MCP tools if available:
   - Navigate to pages affected by recent changes
   - Check for console errors
   - Take screenshots and visually confirm rendering
5. **Report**: Pass/fail for each step with any error output.
