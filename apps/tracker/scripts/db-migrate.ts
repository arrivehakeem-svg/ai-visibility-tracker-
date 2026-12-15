/**
 * Migrasi MySQL tracker (tanpa ORM) — F0-04.
 * File db/migrations: NNN_nama.up.sql / NNN_nama.down.sql, dicatat di
 * schema_migrations. DDL MySQL tidak transaksional: file yang gagal di
 * tengah bisa tertinggal sebagian; perbaiki lalu jalankan ulang.
 * Pakai: pnpm db:migrate up|rollback|status|fresh
 * `fresh` menghancurkan semua tabel: wajib ALLOW_DB_FRESH=true.
 */
import { readdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import mysql from "mysql2/promise";

const here = dirname(fileURLToPath(import.meta.url));
const dir = join(here, "..", "db", "migrations");

async function connect() {
	if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL belum diatur (lihat .env.example).");
	return mysql.createConnection({ uri: process.env.DATABASE_URL, multipleStatements: true });
}

async function ensureTable(conn: mysql.Connection) {
	await conn.query(
		"CREATE TABLE IF NOT EXISTS schema_migrations (name VARCHAR(128) NOT NULL, applied_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), PRIMARY KEY (name)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
	);
}

async function appliedNames(conn: mysql.Connection): Promise<string[]> {
	const [rows] = await conn.query("SELECT name FROM schema_migrations ORDER BY name");
	return (rows as { name: string }[]).map((r) => r.name);
}

async function listUps(): Promise<string[]> {
	const files = await readdir(dir);
	return files.filter((f) => f.endsWith(".up.sql")).sort();
}

async function runFile(conn: mysql.Connection, file: string) {
	const sql = await readFile(join(dir, file), "utf8");
	await conn.query(sql);
}

async function up(conn: mysql.Connection) {
	const done = new Set(await appliedNames(conn));
	for (const file of await listUps()) {
		const name = file.replace(/\.up\.sql$/, "");
		if (done.has(name)) { console.log("lewati (sudah jalan):", name); continue; }
		console.log("jalan:", name);
		await runFile(conn, file);
		await conn.query("INSERT INTO schema_migrations (name) VALUES (?)", [name]);
	}
}

async function rollback(conn: mysql.Connection) {
	const done = await appliedNames(conn);
	const last = done.at(-1);
	if (!last) { console.log("tidak ada migrasi untuk di-rollback."); return; }
	const down = `${last}.down.sql`;
	console.log("rollback:", last);
	await runFile(conn, down);
	await conn.query("DELETE FROM schema_migrations WHERE name = ?", [last]);
}

async function status(conn: mysql.Connection) {
	const done = new Set(await appliedNames(conn));
	for (const file of await listUps()) {
		const name = file.replace(/\.up\.sql$/, "");
		console.log(`${done.has(name) ? "APPLIED" : "PENDING"}  ${name}`);
	}
}

async function fresh(conn: mysql.Connection) {
	if (process.env.ALLOW_DB_FRESH !== "true") {
		throw new Error("fresh ditolak: set ALLOW_DB_FRESH=true (ini menghapus semua tabel tracker).");
	}
	const done = await appliedNames(conn);
	for (const name of [...done].reverse()) {
		await runFile(conn, `${name}.down.sql`);
		await conn.query("DELETE FROM schema_migrations WHERE name = ?", [name]);
	}
	await up(conn);
}

const cmd = process.argv[2] ?? "status";
const conn = await connect();
try {
	await ensureTable(conn);
	if (cmd === "up") await up(conn);
	else if (cmd === "rollback") await rollback(conn);
	else if (cmd === "fresh") await fresh(conn);
	else if (cmd === "status") await status(conn);
	else throw new Error(`perintah tidak dikenal: ${cmd} (pakai up|rollback|status|fresh)`);
} finally {
	await conn.end();
}
