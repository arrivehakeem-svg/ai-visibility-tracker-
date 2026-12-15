# Skema MySQL tracker (F0-04)

Sumber kebenaran: Tech Spec cPanel v03 §3 (`final/2026-12-15_AI-Visibility-Tracker_Tech-Spec-cPanel_v03.md` di folder agen). File di sini adalah salinan verbatim §3.2–§3.5, bukan skema karangan baru.

| File | Isi |
|---|---|
| `migrations/001_init.up.sql` | 25 tabel Tech Spec §3.2–§3.5 (InnoDB, utf8mb4/utf8mb4_unicode_ci, ULID `CHAR(26)`, `DATETIME(3)` UTC) |
| `migrations/001_init.down.sql` | Rollback: DROP 25 tabel urutan terbalik |
| `migrations/002_indexes.check.sql` | Query verifikasi index wajib §3.6 (sudah inline di 001) |

## Cara pakai

```bash
cp ../../.env.example .env   # isi DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD
pnpm db:migrate up            # terapkan migrasi yang belum jalan
pnpm db:migrate status        # APPLIED/PENDING
pnpm db:seed                  # org tribun + admin + project contoh (idempoten)
pnpm db:migrate rollback      # lepas migrasi terakhir
pnpm db:migrate fresh         # HAPUS semua tabel + jalan ulang (wajib ALLOW_DB_FRESH=true)
```

## Risiko yang belum terverifikasi (uji di spike F0-08, hosting nyata)

1. **MariaDB vs MySQL**: DDL memakai `DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3)` dan `CHECK (... REGEXP ...)` pada `projects`. MariaDB 10.6 dapat menolak `REGEXP` di CHECK atau presisi timestamp tertentu. Bila ditolak, fallback sesuai catatan Tech Spec §3.2: validasi format `HH:MM` di aplikasi, bentuk CHECK disederhanakan. Jangan mengubah 001 tanpa spike.
2. Belum ada server MySQL/MariaDB di mesin pengembangan sesi ini, jadi `up`/rollback/seed **belum pernah dijalankan terhadap DB nyata**. Status F0-04: artefak selesai, verifikasi runtime menunggu F0-08.
3. `packages/lib` (fork Elmo) masih memakai skema PostgreSQL lama. Konversi menyeluruh adalah pekerjaan Fase 1+ setelah spike profil lolos, bukan bagian F0-04.
