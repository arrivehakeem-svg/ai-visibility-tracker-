/**
 * cPanel Node.js Selector startup file (Passenger).
 *
 * `next build` writes the self-contained server to `.next/standalone/server.js`
 * (Next `output: "standalone"`). The postbuild script copies `.next/static` and
 * `public` next to it, so changing into that directory is enough to boot the
 * production server under Passenger, which injects the listen port/socket.
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const standaloneDir = join(process.cwd(), ".next", "standalone");
const serverFile = join(standaloneDir, "server.js");

if (!existsSync(serverFile)) {
	console.error("Production build not found. Run `pnpm --filter @workspace/tracker build` first.");
	process.exit(1);
}

process.chdir(standaloneDir);
await import(pathToFileURL(serverFile).href);
