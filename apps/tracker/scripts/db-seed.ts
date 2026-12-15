/**
 * Seed awal — F0-04: organisasi `tribun`, user admin pertama, 1 project contoh.
 * Idempoten: dijalankan ulang tidak menggandakan data.
 * Wajib env: DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD (min. 12 karakter).
 * Opsional: ADMIN_NAME (default "Admin").
 * Rotasi password admin lama: set ROTATE_ADMIN_PASSWORD=true — hanya dengan
 * flag eksplisit itu password_hash user yang sudah ada diganti dari
 * ADMIN_PASSWORD. Tanpa flag, password user lama TIDAK disentuh (seed ulang
 * dengan env lama tidak boleh diam-diam mengembalikan password produksi ke
 * nilai dummy). Ketik password baru langsung di terminal/cPanel oleh user
 * berwenang; jangan pernah lewat chat/laporan.
 */
import bcrypt from "bcryptjs";
import mysql from "mysql2/promise";
import { ulid } from "ulid";

const { DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = process.env;
if (!DATABASE_URL) throw new Error("DATABASE_URL belum diatur (lihat .env.example).");
if (!ADMIN_EMAIL) throw new Error("ADMIN_EMAIL belum diatur.");
if (!ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
	throw new Error("ADMIN_PASSWORD wajib diisi dan minimal 12 karakter.");
}

const conn = await mysql.createConnection({ uri: DATABASE_URL, multipleStatements: true });
try {
	let [orgRows] = await conn.query("SELECT id FROM organizations WHERE slug = 'tribun'");
	let orgId = (orgRows as { id: string }[])[0]?.id;
	if (!orgId) {
		orgId = ulid();
		await conn.query("INSERT INTO organizations (id, name, slug, settings) VALUES (?, 'Tribun', 'tribun', '{}')", [orgId]);
		console.log("organisasi tribun dibuat:", orgId);
	}

	const [userRows] = await conn.query("SELECT id FROM users WHERE email = ?", [ADMIN_EMAIL]);
	let adminId = (userRows as { id: string }[])[0]?.id;
	const hash = await bcrypt.hash(ADMIN_PASSWORD, 12);
	if (!adminId) {
		adminId = ulid();
		await conn.query(
			"INSERT INTO users (id, organization_id, email, name, password_hash, role, status) VALUES (?, ?, ?, ?, ?, 'admin', 'active')",
			[adminId, orgId, ADMIN_EMAIL, ADMIN_NAME ?? "Admin", hash],
		);
		console.log("user admin dibuat:", ADMIN_EMAIL);
	} else if (process.env.ROTATE_ADMIN_PASSWORD === "true") {
		await conn.query("UPDATE users SET role = 'admin', status = 'active', password_hash = ? WHERE id = ?", [hash, adminId]);
		console.log("user admin sudah ada: peran dipastikan admin dan password dirotasi dari ADMIN_PASSWORD:", ADMIN_EMAIL);
	} else {
		await conn.query("UPDATE users SET role = 'admin', status = 'active' WHERE id = ?", [adminId]);
		console.log("user admin sudah ada, peran dipastikan admin (password tidak diubah):", ADMIN_EMAIL);
	}

	const [projRows] = await conn.query("SELECT id FROM projects WHERE organization_id = ? AND slug = 'contoh'", [orgId]);
	if ((projRows as unknown[]).length === 0) {
		await conn.query(
			"INSERT INTO projects (id, organization_id, name, slug, description, created_by, enabled_engines) VALUES (?, ?, 'Project Contoh', 'contoh', 'Project contoh hasil seed F0-04. Hapus atau ganti sebelum produksi.', ?, '[\"google_ai_overviews\",\"perplexity\",\"chatgpt\",\"copilot\"]')",
			[ulid(), orgId, adminId],
		);
		console.log("project contoh dibuat (slug: contoh).");
	} else {
		console.log("project contoh sudah ada, dilewati.");
	}
	console.log("seed selesai.");
} finally {
	await conn.end();
}
