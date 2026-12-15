/**
 * Heartbeat cron — F0-07. Dipanggil cron cPanel (CLI) tiap 5 menit:
 *   node scripts/cron-heartbeat.ts   (atau: pnpm cron:heartbeat)
 * Menulis logs/cron-heartbeat.json; endpoint /api/health membacanya
 * sebagai `lastCron` agar terlihat bila cron berhenti jalan.
 * Override lokasi: CRON_HEARTBEAT_FILE.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const file = process.env.CRON_HEARTBEAT_FILE ?? join(process.cwd(), "logs", "cron-heartbeat.json");
const payload = {
	lastRunAt: new Date().toISOString(),
	source: process.argv[2] ?? "cli",
};
await mkdir(dirname(file), { recursive: true });
await writeFile(file, JSON.stringify(payload, null, 2) + "\n", "utf8");
console.log("heartbeat tertulis:", file, payload.lastRunAt);
