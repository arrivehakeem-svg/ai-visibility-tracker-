# Deployment cPanel — AI Visibility Tracker (Profil B)

URL produksi: `https://firmgraph.com/aimonitoring` (sub-path pada domain utama, bukan subdomain). Acuan: Tech Spec cPanel v03 §0.1, §2.1, §10.

## Struktur di hosting

```
~/aimonitoring/             <- root aplikasi Node (di LUAR public_html, terverifikasi di hosting)
    ├── server.js            <- startup file aplikasi Node (Passenger)
    ├── scripts/             <- cron-heartbeat.ts ikut ter-deploy (postbuild menyalinnya)
    ├── logs/                <- dibuat cron: logs/cron-heartbeat.json dibaca /api/health
    └── .env                 <- di luar webroot bila layout hosting mengizinkan;
                                bila tidak, chmod 600 dan pastikan tidak terlayani statis
public_html/                 <- situs root firmgraph.com (JANGAN disentuh)
```

- Aplikasi Node di cPanel: buat aplikasi lewat **cPanel → Setup Node.js App**, application root = `aimonitoring`, startup file = `server.js`.
- `basePath` Next.js sudah `/aimonitoring` (`apps/tracker/next.config.ts`); aset `_next/*` dan rute API otomatis di bawah sub-path itu.
- `.htaccess` root **jangan** ditimpa. Bila Passenger menolak mount sub-path, itu temuan spike F0-02 — catat di `docs/host-capabilities.md`, jangan diakali dengan rewrite global.

## Deploy manual (FTP / File Manager cPanel)

1. Lokal: `pnpm --filter @workspace/tracker build`
2. Salin isi `.next/standalone/` (setelah postbuild memasukkan `.next/static`, `public`, dan `scripts`) ke root aplikasi `~/aimonitoring/` di hosting (bukan `public_html/`), termasuk `server.js` di root folder aplikasi.
3. Pastikan `.env` produksi terisi (`DATABASE_URL` MySQL hosting, `APP_URL`/`AUTH_URL` = `https://firmgraph.com/aimonitoring`, `CRON_SECRET`, `ELMO_ENCRYPTION_KEY`) dan tidak ikut ter-upload dari contoh lokal.
4. Sekali saja per rilis skema: `pnpm db:migrate up` lalu `pnpm db:migrate status` (dari folder aplikasi di hosting bila Node CLI tersedia;alternatifnya impor SQL lewat phpMyAdmin sesuai `apps/tracker/db/README.md`).
5. Restart aplikasi di cPanel → Setup Node.js App.
6. Smoke test: `GET https://firmgraph.com/aimonitoring/api/health` harus `status: "ok"`, dan halaman root `https://firmgraph.com/` tetap normal.

## Cron (cPanel → Cron Jobs, interval minimum 5 menit)

```bash
# Heartbeat: bukti cron hidup, dibaca /api/health sebagai lastCron.
# Node 24 menjalankan .ts langsung (type stripping); skrip ini hanya memakai API Node bawaan.
cd /home/<user-hosting>/aimonitoring && mkdir -p logs && /home/<user-hosting>/nodevenv/<app>/24/bin/node scripts/cron-heartbeat.ts >> logs/cron-heartbeat.log 2>&1
# PENTING (terverifikasi di produksi): `node` polos TIDAK dikenal cron cPanel
# (error "node: command not found" di logs/cron-heartbeat.log) — wajib path
# lengkap biner Node app dari nodevenv, dan root aplikasi /home/<user>/aimonitoring
# (BUKAN ~/public_html/aimonitoring).

# Scheduler/proses batch menyusul di Fase 3 (antrian tabel MySQL, Tech Spec §6)
```

Verifikasi: `GET /aimonitoring/api/health` harus menunjukkan `lastCron` terisi waktu beberapa menit terakhir (sebelum cron pertama jalan nilainya `null`, itu jujur, bukan sehat).

## Rotasi password admin seed (wajib sebelum data produksi)

Password dummy hasil seed F0-04 **tidak** berubah hanya dengan menjalankan seed ulang. Rotasi harus eksplisit dan password baru hanya diketik oleh user berwenang langsung di cPanel/terminal, tidak lewat chat:

1. Di cPanel → Cron Jobs buat cron sekali jalan (`*/5` lalu hapus setelah sukses) dengan perintah satu baris: `cd /home/<user-hosting>/aimonitoring && ROTATE_ADMIN_PASSWORD=true ADMIN_EMAIL='<email-admin>' ADMIN_PASSWORD='<password-baru-min-12>' DATABASE_URL='<dari env aplikasi>' /home/<user-hosting>/nodevenv/<app>/24/bin/node scripts/db-seed.ts` (path nodevenv lengkap, sama seperti cron heartbeat) — semua nilai diketik di UI cPanel, tidak disalin ke chat/laporan.
2. `db-seed.ts` di produksi butuh paket `bcryptjs`, `mysql2`, `ulid` di root aplikasi; bila belum ada, pasang dulu lewat cPanel → Setup Node.js App → NPM Install (atau `npm install --no-save bcryptjs@3 mysql2@3 ulid@3` dalam perintah yang sama).
3. Hapus cron rotasi itu segera setelah log/output sukses, lalu verifikasi login admin Fase 1 dengan password baru berhasil dan password dummy ditolak.

## Implikasi sub-path yang sudah diketahui

- Cookie sesi tidak boleh memakai prefix `__Host-` (syaratnya `Path=/`); pakai `Path=/aimonitoring`.
- Callback OAuth Google persis: `https://firmgraph.com/aimonitoring/api/auth/google/callback`.
- Semua URL absolut di kode/UI harus menyertakan `/aimonitoring`; jangan hardcode root `/`.
