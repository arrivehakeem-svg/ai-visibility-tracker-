/**
 * Next's standalone output does not include `.next/static` or `public` by
 * design. Copy them beside the generated server so the cPanel startup file
 * (apps/tracker/server.js after flattening on upload) serves CSS/JS/images.
 *
 * In a pnpm workspace Next traces from the repo root, so server.js lands at
 * `.next/standalone/apps/<pkg>/server.js`, not the standalone root. Locate it
 * instead of assuming a fixed path (previous version failed exactly there).
 */
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const standaloneDir = join(appDir, ".next", "standalone");

function findServer(dir, depth = 0) {
	if (depth > 4 || !existsSync(dir)) return null;
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		if (entry.isFile() && entry.name === "server.js") return join(dir, entry.name);
		if (entry.isDirectory() && entry.name !== "node_modules") {
			const hit = findServer(join(dir, entry.name), depth + 1);
			if (hit) return hit;
		}
	}
	return null;
}

const serverFile = findServer(standaloneDir);
if (!serverFile) {
	console.error("Missing standalone server.js; run `next build` first.");
	process.exit(1);
}
const serverDir = dirname(serverFile);

const staticDest = join(serverDir, ".next", "static");
rmSync(staticDest, { recursive: true, force: true });
mkdirSync(dirname(staticDest), { recursive: true });
cpSync(join(appDir, ".next", "static"), staticDest, { recursive: true });

// Cron heartbeat (F0-07) runs on the host with plain `node`, outside Next:
// ship scripts/ beside the server or cPanel cron has nothing to execute.
const scriptsDest = join(serverDir, "scripts");
rmSync(scriptsDest, { recursive: true, force: true });
cpSync(join(appDir, "scripts"), scriptsDest, { recursive: true });

const publicSrc = join(appDir, "public");
if (existsSync(publicSrc)) {
	const publicDest = join(serverDir, "public");
	rmSync(publicDest, { recursive: true, force: true });
	cpSync(publicSrc, publicDest, { recursive: true });
}

console.log(`Standalone bundle ready: ${serverFile} (static copied beside it)`);
