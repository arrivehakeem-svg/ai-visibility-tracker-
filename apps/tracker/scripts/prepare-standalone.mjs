/**
 * Next's standalone output does not include `.next/static` or `public` by
 * design. Copy them beside the generated server so `node server.js` (the cPanel
 * startup file) serves CSS/JS/images without an extra manual step.
 */
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const standaloneDir = join(appDir, ".next", "standalone");

if (!existsSync(join(standaloneDir, "server.js"))) {
	console.error("Missing .next/standalone/server.js; run `next build` first.");
	process.exit(1);
}

const staticSrc = join(appDir, ".next", "static");
const staticDest = join(standaloneDir, ".next", "static");
rmSync(staticDest, { recursive: true, force: true });
mkdirSync(dirname(staticDest), { recursive: true });
cpSync(staticSrc, staticDest, { recursive: true });

const publicSrc = join(appDir, "public");
const publicDest = join(standaloneDir, "public");
if (existsSync(publicSrc)) {
	rmSync(publicDest, { recursive: true, force: true });
	cpSync(publicSrc, publicDest, { recursive: true });
}

console.log("Standalone bundle ready: .next/standalone (entry: server.js)");
