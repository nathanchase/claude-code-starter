---
name: console-smoke
description: Drive a real browser across the app's highest-traffic routes and collect every console error, page error, failed request and 4xx response. Use to find runtime problems that typecheck, lint and the unit suite all pass over — hydration mismatches, dropped meta tags, image 403s, logging noise.
argument-hint: "[--set core,detail,browse | --routes /a /b]"
allowed-tools: Read Bash Grep Glob
disable-model-invocation: false
---

# Console smoke test

Loads real pages in a real browser and reports what they complain about.

This catches a class nothing else does. Typecheck, lint and unit tests all pass
on a hydration mismatch, a meta tag that vanishes after hydration, an image
returning 403, and a route that quietly redirects to login. A server-side log
collector does not see them either: those record `console.*` and thrown errors,
so HTTP 4xx and failed subresource requests never reach them.

> **Fill in `ROUTE_SETS` at the top of `console-smoke.mjs` before first use.**
> It ships with `/` and nothing else. The script exits non-zero rather than
> reporting a clean sweep it never performed.

## Prerequisites

- Your dev server running. Check the port first (`lsof -ti:3000`); start it if
  absent and wait for it to answer before going on.
- `@playwright/test` installed, and a Chromium install. If Chromium is missing,
  `npx playwright install chromium` gets it. On a machine where that needs sudo,
  ask the user to run it.
- `curl`, for the `wellKnown` probe only. Steps 1, 2 and 3 work without it.

## Step 1: Run the smoke pass

Keep stdout and stderr apart. stdout is the JSON result, stderr is per-route
progress.

Budget roughly 7 seconds per route, and treat that as a floor: one slow route
can cost a minute on its own. **Run it in the background.** In the foreground it
gets killed at the Bash tool's two-minute default and leaves an empty result
file.

```bash
mkdir -p .data/smoke
node .claude/skills/console-smoke/console-smoke.mjs \
  > .data/smoke/latest.json 2> .data/smoke/latest.progress
```

Run that with `run_in_background: true`, then watch
`.data/smoke/latest.progress` for per-route lines. Add `.data/` to `.gitignore`
so results never land in a commit.

If the run dies partway, the JSON is still written with `"partial": true` and
whatever routes finished. A failure that stopped the run outright also sets
`"fatal"`. **Check both before reading a result as a clean sweep, and check the
file is not empty first:**

Run this **after the background job reports it has exited**, and treat it as the
gate before any other query:

```bash
if [ -s .data/smoke/latest.json ]; then
  jq -r '"partial=\(.partial)  fatal=\(.fatal // "none")  routes=\(.results|length)/\(.requested)"' .data/smoke/latest.json
else
  echo 'NO RESULT - the run wrote nothing. Read .data/smoke/latest.progress and the stderr.'
fi
```

The `if` is not decoration. Every `jq` query against a zero-byte file prints
nothing and exits 0, so piping an empty file into the checks below reads exactly
like a clean sweep. The run exits 1 on a fatal, but `>` sends stdout to the file
and that exit code is easy to miss.

The file is legitimately zero bytes for the whole sweep — the JSON is written
once at the end — so this says nothing useful while the run is still going. Watch
`.data/smoke/latest.progress` for that.

Narrow it while iterating on one area:

```bash
node .claude/skills/console-smoke/console-smoke.mjs --set core > .data/smoke/latest.json 2> /dev/null
node .claude/skills/console-smoke/console-smoke.mjs --routes /about "/search?q=test" > .data/smoke/latest.json 2> /dev/null
```

Other flags: `--settle <ms>` (default 4000) for slow pages, `--headed` to watch
it happen.

Two argument rules, both enforced with exit 2 rather than a silent default:
**`--set` and `--routes` are mutually exclusive** (routes would win and the set
would be ignored), and **each flag may be given only once** (a repeat used to
keep the last value and drop the first).

Exit 2 happens before any JSON is written, so a bad invocation through `>` leaves
the result file truncated to zero bytes. Read the stderr line rather than the
file when the run exits non-zero immediately.

### The `wellKnown` block

If you ship a mobile wrapper, each run also probes two files that have to be
fetchable by something that is not a browser:

| File | Breaks when it 403s |
|---|---|
| `/.well-known/assetlinks.json` | Android App Links. The TWA shows a browser URL bar. |
| `/.well-known/apple-app-site-association` | iOS Universal Links, and password autofill association. |

Neither Google nor Apple solves a JS challenge, and neither sends a cookie or a
`sec-fetch-mode` header, so both match most bot-throttle rules every time. That
can 403 for months with nothing reporting it. A WAF usually only sits in front of
production, so this only means something there:

```bash
SMOKE_BASE=https://your-site.example node .claude/skills/console-smoke/console-smoke.mjs \
  --routes / > .data/smoke/wellknown.json 2> /dev/null
```

A clean result is `"problems": []` on both. Anything else, especially a
`cf-mitigated` line, means a WAF rule is in front of them.

**The probe shells out to `curl`, and that is not incidental.** Two Node
approaches were tried against a path a WAF was actively challenging and both
reported a false 200: `fetch` sends `Sec-Fetch-Mode: cors`, which such rules
commonly exclude, and `node:https` got 200 where curl got 403, because a managed
challenge weighs the TLS fingerprint. Do not "simplify" it back to `fetch`.

**Empty** the `WELL_KNOWN` array if you have no mobile wrapper. Do not delete the
const: two places still reference it, and removing it throws.

## Step 2: Group the output

**Never read the raw JSON top to bottom.** It runs to thousands of lines and
most of it is one problem repeated. Group first, read second.

```bash
# What kinds of problem, and how many
jq -r '.results[].entries[].kind' .data/smoke/latest.json | sort | uniq -c | sort -rn

# Per route
jq -r '.results[] | "\(.status)  \(.ms)ms  \(.route)  \(.entries | length) issues"' .data/smoke/latest.json

# Console output, deduped, with the routes that hit each.
# Warnings are included on purpose: many frameworks log the useful half of a
# hydration mismatch through console.warn and only a generic summary through
# console.error. Filter to errors and you get the summary with no element.
jq -r '.results[] as $r | $r.entries[] | select(.kind == "console.error" or .kind == "console.warning" or .kind == "pageerror")
       | "\(.text | split("\n")[0] | .[0:120])\t\($r.route)"' .data/smoke/latest.json \
  | sort | awk -F'\t' '{c[$1]=c[$1]" "$2; n[$1]++} END {for (k in n) printf "%dx  %s\n     %s\n\n", n[k], k, c[k]}'

# 4xx and 5xx by path shape. A server route returning 500 during the sweep is
# the most actionable thing this tool produces; do not drop it.
jq -r '.results[].entries[] | select((.kind | startswith("http4")) or (.kind | startswith("http5"))) | "\(.kind) \(.text)"' .data/smoke/latest.json | sort | uniq -c

# Routes that redirected. A 302 to /login records a green 200 and the console
# output of the login page, which is a silent false pass.
jq -r '.results[] | select(.redirectedTo) | "\(.route)  ->  \(.redirectedTo)"' .data/smoke/latest.json

# Routes that errored or timed out. These show as `null  60012ms` in the
# per-route view with the reason nowhere, so ask for it directly.
jq -r '.results[] | select(.navError) | "\(.route)  \(.navError)"' .data/smoke/latest.json

# The well-known probes, if you kept them
jq -r '.wellKnown[] | "\(.path)  \(.status)  \(.problems | if length == 0 then "ok" else join("; ") end)"' .data/smoke/latest.json

# Failed requests grouped by host
jq -r '.results[].entries[] | select(.kind == "requestfailed") | .text' .data/smoke/latest.json \
  | sed -E 's#^([A-Z]+) (https?://[^/]+).*:: (.*)$#\2 \3#' | sort | uniq -c | sort -rn
```

## Step 3: Separate yours from theirs

Most of the raw volume is third-party and not actionable. Build your own known-
noise list as you go; it is usually ad partners, analytics beacons and embedded
players (`ERR_BLOCKED_BY_ORB`, `ERR_ABORTED` against tracker domains, iframe
`postMessage` origin mismatches, `Unrecognized feature:` warnings).

Worth chasing:

- `pageerror`, and any `console.error` that is not a third-party resource load
- hydration mismatch warnings of any kind
- head and meta warnings — usually a tag present in the SSR HTML and gone after
  hydration
- framework warnings naming one of your own components
- 4xx or 5xx on one of your own paths
- any route with a non-null `redirectedTo`
- your own client log calls surfacing in the console: read the action or message
  and go to the source

## Step 4: Report

**Group by root cause, not by route.** One layout bug shows up on fifteen routes
and is one finding. For each: what the browser said verbatim, the file and line,
why it happens, what it costs a user, and the smallest fix.

Say plainly which findings are reproduced and which are read from the code. A
production-gated code path cannot be observed on a dev server, so some claims can
only be code-read. Label those.

## Extending the route list

Routes live in `ROUTE_SETS` in `console-smoke.mjs`. Two rules:

**Use real slugs.** A 404 renders the error page and reports nothing about the
page you meant to test. Check before adding:
`curl -s -o /dev/null -w '%{http_code}' -m 60 http://localhost:3000<route>`

**Logged-out routes only**, unless you wire up auth. Anything that redirects to
a login page is a false pass. The script flags it in `redirectedTo`, reading
`page.url()` only after the settle wait so a client-side guard that redirects
during hydration is caught too, but a flagged route is still not covered. To cover authenticated routes, log in once with
Playwright, save `storageState` to a gitignored file, and load it in
`browser.newContext()`.

## Pairing it with your logs

The browser tells you a page misbehaved; your server-side logs tell you what the
server did during that same load. If your log collector stamps a per-page-load
id into the SSR HTML, read it in the script alongside each result and join on it.

Two blind spots to respect if you do. A cached route bakes that id into the
cached HTML, so every load inside the cache window shares the id of the request
that primed it — trust it only on uncached pages. And a redirect usually emits no
request-summary event, so redirects never appear in the server-side view at all.
