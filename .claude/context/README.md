# Context Files

This directory holds domain-specific reference documentation that Claude Code can read during sessions.

## Purpose

Context files provide Claude with detailed knowledge about specific domains in your project — API endpoints, data models, architecture decisions, integration patterns, etc. Unlike rules (which are auto-loaded every session), context files are read on-demand when relevant.

## Usage

Organize by domain:

```
.claude/context/
├── api/
│   ├── overview.md          # API architecture, all endpoints
│   ├── authentication.md    # Auth flows, JWT, error codes
│   ├── error-handling.md    # HTTP status codes, interceptors
│   └── <domain>.md          # Domain-specific endpoints
├── architecture/
│   ├── data-flow.md         # How data moves through the system
│   └── deployment.md        # CI/CD, hosting, environments
└── integrations/
    └── <service>.md         # Third-party service documentation
```

## Writing Context Files

- Use Markdown with clear headings
- Include code examples (TypeScript types, API request/response shapes)
- Document the mapping between frontend and backend types
- Keep files focused on one domain
- Update when APIs or integrations change

## Referencing in AGENTS.md

Add a section to your AGENTS.md pointing Claude to these files:

```markdown
## API Integration

Check `.claude/context/api/` before:
- Implementing API calls
- Working with auth flows
- Modifying cross-boundary types
- Debugging API issues
```
