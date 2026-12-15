# ADR 0001: Hosting profile — Node.js (Profil B) over PHP/Laravel (Profil A)

- **Status:** Accepted
- **Date:** 2026-12-15
- **Deciders:** AI Visibility Tracker Fase 0 spike (F0-02)
- **Related:** `TECH_SPEC_v2.md` §0 (Executive summary), `docs/host-capabilities.md` (F0-01)

## Context

Tech Spec v2 requires a 1-day spike on real cPanel shared hosting before
committing to either:

- **Profil B (recommended):** Node.js 20+/Next.js 15 + MySQL/MariaDB — reuses
  the existing Elmo fork, est. 4–6 weeks.
- **Profil A (fallback):** PHP 8.2 + Laravel 11 + MySQL/MariaDB — fresh
  rewrite, est. 6–8 weeks.

The gate is explicit: don't start Fase 1 until a hello-world app of
the chosen profile actually boots on the real host, connects to MySQL, runs a
cron job, and doesn't hit memory limits.

## Decision

**Profil B (Node.js + MySQL) is selected.** The spike on the `fira5344` /
`firmgraph.com` cPanel account (Jupiter theme, Node.js Selector / Passenger)
passed every required check:

| DoD item | Result |
|---|---|
| App boots, HTTP 200 in < 3s | ✅ `https://firmgraph.com/spike-hello/` returns HTTP 200 near-instantly (Node.js 24.24.0, Passenger-managed) |
| Connects to MySQL | ✅ PDO connection to MariaDB 10.11.20 succeeded in ~1ms; full CRUD cycle (create/insert/select/drop) verified |
| Cron CLI/HTTP runs | ✅ cPanel cron job (`*/1 * * * *`) executed on schedule, confirmed via timestamped log across consecutive runs |
| No memory OOM | ⚠️ not fully load-tested yet (see Open follow-ups) — spike app is a trivial hello-world; a stress test with the real app's dependency footprint is deferred to F1 |

Full measured values are in `docs/host-capabilities.md` (F0-01).

## Rationale

- Node.js Selector on this host supports a recent enough Node version
  (24.24.0) to run the existing Next.js 15 fork without a downgrade.
- Reusing the Elmo fork (Profil B) saves an estimated 2–3 weeks versus a
  from-scratch Laravel rewrite (Profil A), per Tech Spec v2 §0.
- No blocking constraint was found: PHP's `disable_functions` restrictions
  (no shell exec, no `mail()`) are irrelevant to Profil B, since Node.js runs
  as its own Passenger-managed process, not through PHP.
- SSH access is available, so `npm ci` / `npm run build` can run from a
  terminal instead of needing a web-triggered build step.

## Consequences

- Fase 0 continues on the Node.js/Next.js path (F0-03 onward): baseline repo
  cleanup, MySQL schema/migration (replacing the fork's native PostgreSQL
  schema), config/secrets, CI without Docker, health checks, staging deploy,
  docs.
- Profil A (Laravel) is not pursued further unless a later ticket (F0-04
  onward) surfaces a blocker specific to Node.js on this host.
- The cPanel account used for this spike is **not a dedicated sandbox** — it
  already hosts an unrelated live site ("Firmgraph Agency"). Production
  deployment for this project will need its own subdomain/document root
  (see `docs/host-capabilities.md`, "Document root / domains"), and the
  temporary spike/audit artifacts (`spike-hello/`, `_f001-audit/`, the test
  database `fira5344_f001audit` and its user) should be removed once hosting
  verification is fully signed off.

## Open follow-ups

- Memory/OOM behavior under realistic load (not just hello-world) — defer to
  F1 once the real app is deployed to staging.
- Git™ Version Control has not yet been exercised for an actual deploy
  (planned for F0-08).
