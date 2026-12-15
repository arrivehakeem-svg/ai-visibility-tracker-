# Runbook: health check tidak sehat

Endpoint: `GET https://firmgraph.com/aimonitoring/api/health`

| Gejala | Arti | Tindakan |
|---|---|---|
| HTTP 503, `status: "unconfigured"` | `DATABASE_URL` kosong/salah env di aplikasi Node | Periksa `.env` aplikasi di cPanel (bukan `.env.example`), restart aplikasi |
| HTTP 503, `status: "error"`, `database: "down"` | MySQL tidak terjangkau (kredensial, user MySQL, atau DB belum dibuat) | Cek user/DB di cPanel → MySQL Databases; uji koneksi dari phpMyAdmin dengan kredensial yang sama |
| HTTP 200 tapi `lastCron: null` / basi | Cron cPanel berhenti atau path heartbeat salah | Periksa Cron Jobs cPanel; jalankan manual dengan path biner lengkap dari nodevenv (cron cPanel tidak mengenal `node` polos): `cd /home/<user-hosting>/aimonitoring && /home/<user-hosting>/nodevenv/<app>/24/bin/node scripts/cron-heartbeat.ts`; cek `logs/cron-heartbeat.log` untuk `command not found`; cek `CRON_HEARTBEAT_FILE` |
| `lastMigration: null` padahal DB `ok` | Tabel `schema_migrations` belum ada | Jalankan `pnpm db:migrate up` (F0-04) |
| Header `x-correlation-id` | Ada di semua respons `/api/*` | Cantumkan saat melapor/log digrep; tanpa header ini berarti request tidak melewati aplikasi |
| Halaman root firmgraph.com ikut berubah | Deploy menimpa `public_html/` root | **Berhenti.** Pulihkan root dari backup FTP/File Manager; deploy ulang hanya ke root aplikasi `~/aimonitoring/` |

Verifikasi berkala: buka URL health; sehat = HTTP 200, `database: "ok"`, `lastCron` dalam 10 menit terakhir, disk tidak penuh.
