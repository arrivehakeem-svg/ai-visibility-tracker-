# Host Capabilities Audit (F0-01)

Measured on the project's cPanel account (`fira5344` / `firmgraph.com`,
Jupiter theme, server `danube.iixcp.rumahweb.net`) on 2026-12-15.

> **Note on the account:** this cPanel account is not an empty sandbox — it
> already hosts an unrelated, live static site ("Firmgraph Agency",
> `public_html/index.html`, `contact.php`, etc.). All audit artifacts for this
> project were created in an isolated subpath (`public_html/_f001-audit/`) and
> an isolated test database/user, and were not allowed to touch existing
> files. These test artifacts should be removed once Fase 0 hosting
> verification is fully signed off.

## PHP

| Item | Value |
|---|---|
| Version | 8.4.28 |
| memory_limit | 256M |
| max_execution_time | 30s |
| max_input_time | 60s |
| upload_max_filesize | 10M |
| post_max_size | 10M |
| allow_url_fopen | 1 (on) |
| open_basedir | empty (no jail) |
| disable_functions | `system, exec, escapeshellarg, escapeshellcmd, passthru, proc_close, proc_get_status, proc_nice, proc_open, proc_terminate, shell_exec, popen, pclose, dl, pfsockopen, leak, apache_child_terminate, posix_kill, posix_mkfifo, posix_setsid, posix_setuid, posix_setpgid, ini_alter, show_source, define_syslog_variables, symlink, syslog, openlog, closelog, ocinumcols, listen, chgrp, apache_note, apache_setenv, debugger_on, debugger_off, ftp_exec, dll, ftp, myshellexec, socket_bind, mail, posix_getwpuid` |

**Implications:**
- No shell/process execution from PHP (`exec`, `shell_exec`, `proc_open`, `system`, `popen`, …) — any build/deploy step that needs a shell must run via SSH/Terminal, not via a web-triggered PHP script.
- `mail()` is disabled — any outbound email (alerts, reports) must go through an external SMTP library/service (e.g. Nodemailer via SMTP, PHPMailer via SMTP), not PHP's native `mail()`.
- `open_basedir` is not set, so no path jail beyond normal file permissions.

**Extensions confirmed present:** `pdo_mysql`, `mysqli`, `sodium`, `curl`, `openssl`, `sqlite3` — all required extensions from Tech Spec §1 are available.

Available PHP versions via MultiPHP Manager: system default is PHP 8.4 (`ea-php84`); `firmgraph.com` shown as "Inherited" (no per-domain override in place).

## Node.js (cPanel Node.js Selector)

- Versions available: 6.17.1 through 24.24.0 (confirmed in Node.js Selector version list).
- Spike app `spike-hello` deployed at `https://firmgraph.com/spike-hello/` using Node.js 24.24.0, default Passenger/LVE-managed `app.js` (`http` module, `server.listen()` with no explicit port — port is injected by Passenger).
- **Result: HTTP 200, body "It works! NodeJS 24.24.0", load is near-instant (well under 3s).**

## MySQL / MariaDB

- Engine confirmed: **MariaDB 10.11.20-MariaDB-cll-lve** (reported by `SELECT VERSION()`).
- Created an isolated test database (`fira5344_f001audit`) and user (`fira5344_f001audituser`, ALL PRIVILEGES scoped to that database only) via Manage My Databases.
- Live connectivity test via `PDO` (`pdo_mysql`, host `localhost`): connected in **~1 ms**, ran `CREATE TABLE` / `INSERT` / `SELECT COUNT(*)` / `DROP TABLE` successfully, then cleaned up.
- **Result: MySQL connection confirmed working, low latency (same-host socket).**

## Cron Jobs

- cPanel Cron Jobs UI available, standard per-minute-granularity fields (Minute/Hour/Day/Month/Weekday/Command).
- Added a live test job: `*/1 * * * * /bin/date >> /home/fira5344/public_html/_f001-audit/cron-test.log 2>&1`.
- **Result: confirmed executing on schedule** — log shows consecutive per-minute runs (`Tue Dec 15 18:29:01 WIB 2026`, `Tue Dec 15 18:30:02 WIB 2026`).
- Tech Spec's planned interval (every 5 minutes) is well within what cPanel supports; no minimum-interval restriction observed beyond the standard 1-minute cron granularity.

## Outbound HTTP

Initial single test (`curl` to `google.com`) timed out once (10s) — retested with multiple hosts and it was a one-off blip, not a systemic egress block:

| Target | Result |
|---|---|
| `https://www.google.com` | HTTP 200, ~440ms |
| `https://1.1.1.1` | HTTP 301, ~30-40ms |
| `https://api.ipify.org` | HTTP 200, ~1.3s |
| `https://httpbin.org/get` | HTTP 200, ~1.8-2.1s |
| `fsockopen google.com:443` | connected |

**Result: outbound HTTPS works.** This matters because the AI-engine integrations (ChatGPT/Perplexity/Copilot APIs, AI Overview scraping) all depend on server-side outbound HTTP calls.

## SSH Access

- Confirmed **available** — "SSH Access" page in cPanel exposes "Manage SSH Keys", meaning SSH is enabled for this account. Useful for running `npm ci`, `npm run build`, `php artisan` commands, etc. that cannot run from a web-triggered PHP process (see `disable_functions` above).

## Git™ Version Control

- Present in cPanel (Files section). Not yet exercised for a real clone/deploy in this pass — to be used in F0-08 (deploy staging).

## Document root / domains

- Primary domain: `firmgraph.com`, home directory `/home/fira5344`.
- `public_html/` already contains the unrelated Firmgraph Agency static site — any real deployment of this project to this account will need its own subdomain or a document-root redirect to a path outside the shared `public_html/`, per Tech Spec §10 ("Jika cPanel tidak mengizinkan symlink `public_html`, arahkan document root ... ke `/home/USER/app/public`").

## Resource usage / memory under load

- The cPanel "Resource Usage" page is a live JS/canvas chart with no usable static data for this audit — not used as a data source.
- Not yet measured: actual memory behavior of the Node app under realistic load (e.g. `process.memoryUsage()` during a batch run). Flagged as an open item for F0-02/F1 performance testing once the real app (not just the hello-world spike) exists.

## Summary vs. Tech Spec v2 constraints (§1)

| Constraint | Status |
|---|---|
| Node.js via cPanel Selector | ✅ confirmed, 24.24.0 available, boots fine |
| MySQL/MariaDB | ✅ confirmed, MariaDB 10.11.20, fast local connection |
| No Docker/root | ✅ consistent with findings (no shell exec, no root tools exposed) |
| PHP extensions (pdo_mysql, curl, openssl, sodium, etc.) | ✅ all present |
| Cron | ✅ works at 1-minute granularity (spec needs 5-minute) |
| Outbound HTTP | ✅ confirmed working |
| SMTP / email | ⚠️ PHP `mail()` disabled — plan for external SMTP from day one (applies mainly to Profil A; Profil B/Node was always going to use Nodemailer via SMTP anyway) |
| SSH | ✅ available for build/deploy steps |
| Git Version Control | ✅ present, not yet exercised |

**Conclusion: Profil B (Node.js + MySQL) is viable on this hosting account.** No blocking issues found for F0-01/F0-02.
