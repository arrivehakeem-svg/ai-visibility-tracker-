import { readFile, statfs } from "node:fs/promises";
import { join } from "node:path";
import mysql from "mysql2/promise";

export const dynamic = "force-dynamic";

/**
 * GET /aimonitoring/api/health — F0-07.
 * 200 hanya bila DATABASE_URL terisi dan SELECT 1 berhasil.
 * Field: database, migrations (migrasi terakhir terpasang), lastCron
 * (heartbeat cron), disk, uptime. Tidak membocorkan secret/detail error DB.
 */
async function checkDatabase(): Promise<{ state: string; lastMigration: string | null }> {
	const url = process.env.DATABASE_URL;
	if (!url) return { state: "unconfigured", lastMigration: null };
	let conn: mysql.Connection | undefined;
	try {
		conn = await mysql.createConnection({ uri: url, connectTimeout: 3000 });
		await conn.query("SELECT 1");
		let lastMigration: string | null = null;
		try {
			const [rows] = await conn.query(
				"SELECT name FROM schema_migrations ORDER BY applied_at DESC LIMIT 1",
			);
			lastMigration = (rows as { name: string }[])[0]?.name ?? null;
		} catch {
			lastMigration = null; // tabel migrasi belum ada: bukan kegagalan DB
		}
		return { state: "ok", lastMigration };
	} catch {
		return { state: "down", lastMigration: null };
	} finally {
		await conn?.end().catch(() => undefined);
	}
}

async function lastCron(): Promise<string | null> {
	const file = process.env.CRON_HEARTBEAT_FILE ?? join(process.cwd(), "logs", "cron-heartbeat.json");
	try {
		const parsed = JSON.parse(await readFile(file, "utf8")) as { lastRunAt?: string };
		return parsed.lastRunAt ?? null;
	} catch {
		return null;
	}
}

async function disk(): Promise<{ freeBytes: number; totalBytes: number } | null> {
	try {
		const s = await statfs(process.cwd());
		return { freeBytes: s.bfree * s.bsize, totalBytes: s.blocks * s.bsize };
	} catch {
		return null;
	}
}

export async function GET() {
	const [db, cron, diskInfo] = await Promise.all([checkDatabase(), lastCron(), disk()]);
	const ok = db.state === "ok";
	return Response.json(
		{
			status: ok ? "ok" : db.state === "unconfigured" ? "unconfigured" : "error",
			timestamp: new Date().toISOString(),
			database: db.state,
			lastMigration: db.lastMigration,
			lastCron: cron,
			disk: diskInfo,
			uptimeSeconds: Math.round(process.uptime()),
			version: process.env.npm_package_version ?? "0.1.0",
		},
		{ status: ok ? 200 : 503 },
	);
}
