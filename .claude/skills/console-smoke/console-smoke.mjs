/**
 * Console smoke test: drive a real browser across the app's highest-traffic
 * routes and record everything the page complains about.
 *
 * Catches what a server-side log collector cannot see. Those record `console.*`
 * and thrown errors, so HTTP 4xx responses and failed subresource requests
 * never reach them. That is where image 403s and aborted beacon posts show up.
 *
 * Emits JSON on stdout and per-route progress on stderr, so progress stays
 * readable while the result is still pipeable.
 *
 *   node .claude/skills/console-smoke/console-smoke.mjs > smoke.json
 *   node .claude/skills/console-smoke/console-smoke.mjs --routes / /about
 *   node .claude/skills/console-smoke/console-smoke.mjs --set core --settle 8000
 *
 * Requires @playwright/test and a Chromium install.
 */
import { spawnSync } from 'node:child_process';
import process from 'node:process';
import { chromium } from '@playwright/test';

// Trailing slash stripped: with it, `BASE + '/'` has pathname '//' while
// page.url() gives '/', so every route would report a false redirect.
const BASE = (process.env.SMOKE_BASE ?? 'http://localhost:3000').replace(/\/$/, '');

/**
 * ---------------------------------------------------------------------------
 * FILL THIS IN. Routes grouped by page type.
 * ---------------------------------------------------------------------------
 *
 * Two rules, both learned the hard way:
 *
 * 1. **Use real slugs.** A 404 renders the error page and reports nothing about
 *    the page you meant to test. Check each one before adding it:
 *      curl -s -o /dev/null -w '%{http_code}' -m 60 http://localhost:3000<route>
 *
 * 2. **Logged-out routes only, unless you wire up auth.** Anything that
 *    redirects to a login page records a green 200 and the console output of
 *    the login page — a silent false pass. To cover authenticated routes, log
 *    in once with Playwright, save `storageState` to a gitignored file, and
 *    load it in `browser.newContext()`.
 */
const ROUTE_SETS = {
  core: [
    '/',
    // '/about',
    // '/login',
  ],
  // detail: ['/item/<a-real-slug>'],
  // browse: ['/search?q=example'],
};

/**
 * ---------------------------------------------------------------------------
 * OPTIONAL. Files that must be fetchable by a client that is not a browser:
 * no cookie, no `sec-fetch-mode`, no JavaScript.
 * ---------------------------------------------------------------------------
 *
 * **Empty the array** if you do not ship a mobile wrapper; do not delete the
 * const, which is referenced below. Keep it if you do: both
 * of these can sit behind a WAF rule returning 403 for months with nothing
 * anywhere reporting it, which breaks Android App Links (the URL bar comes back
 * in the TWA) and iOS Universal Links. A WAF usually only sits in front of
 * production, so these only mean something when SMOKE_BASE points there.
 */
const WELL_KNOWN = [
  { path: '/.well-known/assetlinks.json', contentType: 'application/json' },
  { path: '/.well-known/apple-app-site-association', contentType: 'application/json' },
];

/**
 * Probe one URL the way an external verifier does, and report what came back.
 *
 * **Shells out to curl, deliberately.** Two Node approaches were tried against
 * a path a WAF was actively challenging, and both gave a false pass:
 *
 * - `fetch` sends `Sec-Fetch-Mode: cors`, which many bot rules exclude.
 *   Straight through, reports 200.
 * - `node:https` sends no such header and still got 200 where curl got 403,
 *   with identical headers, on both HTTP/1.1 and HTTP/2. A managed challenge
 *   weighs the TLS fingerprint, and Node's differs from curl's.
 *
 * curl reproduces the stricter treatment. Do not "simplify" it back to `fetch`.
 * A missing curl is reported, not quietly skipped.
 */
function probe(url) {
  // -D - dumps headers to stdout; -o /dev/null drops the body; -m caps the
  // wait. No cookie and no sec-fetch-* headers: that is the point.
  const res = spawnSync('curl', ['-sS', '-o', '/dev/null', '-m', '15', '-D', '-', url], { encoding: 'utf8' });
  if (res.error)
    return { status: null, headers: {}, error: res.error.code === 'ENOENT' ? 'curl is not installed' : String(res.error.message) };
  if (res.status !== 0)
    return { status: null, headers: {}, error: (res.stderr || '').trim() || `curl exited ${res.status}` };

  // Last response block wins, so a redirect chain reports where it ended up.
  const headers = {};
  let status = null;
  for (const line of res.stdout.split(/\r?\n/)) {
    const statusLine = /^HTTP\/[\d.]+ (\d{3})/.exec(line);
    if (statusLine) {
      status = Number(statusLine[1]);
      continue;
    }
    const index = line.indexOf(':');
    if (index > 0)
      headers[line.slice(0, index).trim().toLowerCase()] = line.slice(index + 1).trim();
  }
  return { status, headers };
}

function checkWellKnown() {
  const checks = [];
  for (const { path, contentType } of WELL_KNOWN) {
    const { status, headers, error } = probe(BASE + path);
    const problems = [];
    if (error) {
      problems.push(`request failed: ${error}`);
    }
    else {
      const actual = headers['content-type'] ?? '';
      if (status !== 200)
        problems.push(`expected 200, got ${status}`);
      if (!actual.includes(contentType))
        problems.push(`expected content-type ${contentType}, got ${actual || '(none)'}`);
      // The header Cloudflare sets when it challenges or blocks. Naming it
      // turns "403, no idea why" into "a WAF rule did this".
      if (headers['cf-mitigated'])
        problems.push(`cf-mitigated: ${headers['cf-mitigated']} - a WAF rule is challenging this path`);
    }
    checks.push({ path, status: status ?? null, contentType: headers['content-type'] ?? null, problems });
  }
  return checks;
}

/** A line that is a shell command, as opposed to prose about one. */
const COMMAND_LINE_RE = /^(?:npx|npm|pnpm|yarn|bunx?|node|playwright|sudo|apt(?:-get)?)\s/;

function fail(message) {
  process.stderr.write(`console-smoke: ${message}\n`);
  process.exit(2);
}

/**
 * Every failure here exits non-zero. A smoke test that silently runs with the
 * wrong settings reports a clean sweep it never performed, which is worse than
 * not running at all.
 */
function parseArgs(argv) {
  const opts = { routes: null, sets: null, settle: 4000, headed: false };

  /** Consume up to the next flag, so a value is never mistaken for a route. */
  function takeValues(i) {
    const values = [];
    let j = i + 1;
    while (j < argv.length && !argv[j].startsWith('--')) values.push(argv[j++]);
    return { values, next: j - 1 };
  }

  /**
   * A flag given twice used to keep the last one and drop the first without a
   * word, which is the same silent-wrong-settings failure this function exists
   * to prevent.
   */
  const seen = new Set();
  function once(flag) {
    if (seen.has(flag)) fail(`${flag} was given more than once`);
    seen.add(flag);
  }

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--routes') {
      once(a);
      const { values, next } = takeValues(i);
      if (!values.length) fail('--routes needs at least one route');
      opts.routes = values;
      i = next;
    }
    else if (a === '--set') {
      once(a);
      const { values, next } = takeValues(i);
      if (values.length !== 1) fail('--set needs exactly one comma-separated list');
      opts.sets = values[0].split(',');
      i = next;
    }
    else if (a === '--settle') {
      once(a);
      const { values, next } = takeValues(i);
      // Exactly one value. `--settle 8000 /about` used to set 8000, drop
      // /about, and silently run the whole default route set instead.
      if (values.length !== 1) fail(`--settle needs exactly one value, got ${values.length}`);
      const ms = Number(values[0]);
      if (!Number.isFinite(ms) || ms < 0) fail(`--settle needs a number of milliseconds, got "${values[0] ?? ''}"`);
      opts.settle = ms;
      i = next;
    }
    else if (a === '--headed') { once(a); opts.headed = true; }
    else fail(`unknown argument "${a}"`);
  }
  // Routes win over sets in the resolution below, so passing both would sweep
  // the routes and silently ignore the set — a clean pass over something the
  // caller never asked for.
  if (opts.routes && opts.sets) fail('--routes and --set are mutually exclusive');
  return opts;
}

const opts = parseArgs(process.argv.slice(2));
const routes = opts.routes?.length
  ? opts.routes
  : (opts.sets ?? Object.keys(ROUTE_SETS)).flatMap((s) => {
      if (!ROUTE_SETS[s]) fail(`unknown route set "${s}". Known: ${Object.keys(ROUTE_SETS).join(', ')}`);
      return ROUTE_SETS[s];
    });

if (!routes.length)
  fail('no routes to test. Fill in ROUTE_SETS at the top of this file, or pass --routes.');

const results = [];

/**
 * Emitted from `finally`, so a crash partway through still reports the routes
 * that completed. `partial` tells the reader the sweep is not the whole list,
 * and `fatal` names a failure that stopped the run before any route ran.
 */
let wellKnown = [];
let fatal = null;

function emitResults() {
  const partial = results.length !== routes.length;
  process.stdout.write(`${JSON.stringify({ base: BASE, ranAt: new Date().toISOString(), partial, fatal, requested: routes.length, wellKnown, results }, null, 2)}\n`);
}

/**
 * `chromium.launch` lives inside the try on purpose. Outside it, the likeliest
 * first-run failure — Chromium not installed — killed the process before
 * `finally` could emit anything, leaving a zero-byte result file. Every `jq`
 * check in SKILL.md then prints nothing and exits 0, so the documented
 * "check .partial before trusting it" reads an empty sweep as clean. That is
 * the exact failure this script exists to prevent, in the script itself.
 */
let browser = null;

try {
  wellKnown = WELL_KNOWN.length ? checkWellKnown() : [];

  browser = await chromium.launch({ headless: !opts.headed });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });

  for (const route of routes) {
    // One page per route. A shared page would carry the previous route's
    // listeners and its still-mounted components into the next measurement.
    const page = await ctx.newPage();
    const entries = [];

    // Warnings are collected on purpose. Many frameworks log the useful half of
    // a hydration mismatch through console.warn and only a generic summary line
    // through console.error. Filter to errors and you lose the element.
    page.on('console', (msg) => {
      const type = msg.type();
      if (type !== 'error' && type !== 'warning') return;
      entries.push({ kind: `console.${type}`, text: msg.text().slice(0, 600) });
    });
    page.on('pageerror', err => entries.push({ kind: 'pageerror', text: String(err.stack ?? err).slice(0, 900) }));
    page.on('requestfailed', req => entries.push({
      kind: 'requestfailed',
      text: `${req.method()} ${req.url().slice(0, 220)} :: ${req.failure()?.errorText}`,
    }));
    page.on('response', (res) => {
      if (res.status() >= 400) entries.push({ kind: `http${res.status()}`, text: res.url().slice(0, 220) });
    });

    let status = null;
    let navError = null;
    let finalUrl = null;
    const started = Date.now();
    try {
      const resp = await page.goto(BASE + route, { waitUntil: 'load', timeout: 60000 });
      status = resp?.status() ?? null;
      await page.waitForTimeout(opts.settle);
      // Read here, and only here. After the settle wait, because a client-side
      // route guard redirects during hydration, which is after `goto` resolves —
      // reading any earlier catches server-side 3xx chains only. But before the
      // scroll below, because a page may rewrite its own URL with
      // history.replaceState as you scroll (infinite-scroll pagination does
      // exactly that), and that is not a redirect.
      finalUrl = page.url();
      // Half a page down, to mount whatever is lazy without chasing the footer.
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2)).catch(() => {});
      // Fixed pause for whatever the scroll mounted. --settle is the knob for a
      // slow page; a second one nothing sets is config for a constant.
      await page.waitForTimeout(2500);
    }
    catch (e) {
      navError = String(e).split('\n')[0];
      // Still worth reading: a timeout mid-redirect leaves the page on the
      // destination, and that is what you want reported. Guarded twice over —
      // this runs exactly when the page may be gone, and a failed navigation
      // leaves page.url() at about:blank, whose pathname is "blank" and would
      // otherwise be reported as a redirect on every timed-out route.
      try {
        const url = page.url();
        finalUrl = /^https?:/.test(url) ? url : null;
      }
      catch { /* page is gone; leave finalUrl null */ }
    }
    const ms = Date.now() - started;

    // `page.goto` resolves with the first non-redirect response, so a route that
    // 302s to a login page records a green 200 and the console output of the
    // login page. That is the same silent false pass as a stale slug, and a
    // server-side log collector cannot catch it either: a redirect usually
    // emits no request-summary event at all.
    const redirectedTo = finalUrl && new URL(finalUrl).pathname !== new URL(BASE + route).pathname
      ? finalUrl
      : null;

    results.push({ route, status, ms, navError, redirectedTo, entries });
    const note = redirectedTo ? ` REDIRECTED to ${new URL(redirectedTo).pathname}` : '';
    process.stderr.write(`[done] ${route} -> ${status}${note} (${ms}ms) ${entries.length} issues\n`);
    await page.close();
  }
}
catch (e) {
  // Recorded rather than rethrown, so `finally` still emits a readable document
  // with `fatal` set. Exit code is non-zero below.
  //
  // Playwright's launch error is a one-line message followed by a box-drawing
  // banner, so a naive first-three-lines slice captured the border and the
  // words "Looks like Playwright was just installed or updated" while pushing
  // the actual remedy out. Strip the box characters, drop what is left empty,
  // then keep the message and whichever line tells you what to run.
  const lines = String(e.stack ?? e)
    .split('\n')
    .map(line => line.replace(/[\u2500-\u257f]/g, '').trim())
    .filter(Boolean);
  // Prefer a line that is itself a runnable command over the prose introducing
  // one: Playwright's banner says "Please run the following command" on one
  // line and `npx playwright install` on the next, and only the second is
  // actionable.
  const remedy = lines.slice(1).find(line => COMMAND_LINE_RE.test(line));
  fatal = (remedy ? [lines[0], remedy] : lines.slice(0, 3)).join(' | ');
  process.stderr.write(`console-smoke: run failed before completing: ${fatal}\n`);
}
finally {
  await browser?.close().catch(() => {});
  emitResults();
  // `process.exitCode`, not `process.exit()`. stdout is only synchronous when
  // it is a file or a TTY; through a pipe it is async, and a forced exit can
  // truncate or drop the JSON that was just written — reintroducing the empty
  // result this whole guard exists to prevent, for anyone who pipes to jq
  // instead of redirecting to a file.
  if (fatal) process.exitCode = 1;
}
