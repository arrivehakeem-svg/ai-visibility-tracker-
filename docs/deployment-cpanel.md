# Deployment cPanel — AI Visibility Tracker (Profil B)

URL produksi: `https://firmgraph.com/aimonitoring` (sub-path pada domain utama, bukan subdomain). Acuan: Tech Spec cPanel v03 §0.1, §2.1, §10.

## Struktur di hosting

```
public_html/                 <- situs root firmgraph.com (JANGAN disentuh)
└── aimonitoring/            <- aplikasi tracker
    ├── server.js            <- startup file aplikasi Node (Passenger)
    ├── .next/standalone/    <- hasil build produksi
    └── .env                 <- di luar webroot bila layout hosting mengizinkan;
                                bila tidak, chmod 600 dan pastikan tidak terlayani statis
```

- Aplikasi Node di cPanel: buat aplikasi lewat **cPanel → Setup Node.js App**, application root = `aimonitoring`, startup file = `server.js`.
- `basePath` Next.js sudah `/aimonitoring` (`apps/tracker/next.config.ts`); aset `_next/*` dan rute API otomatis di bawah sub-path itu.
- `.htaccess` root **jangan** ditimpa. Bila Passenger menolak mount sub-path, itu temuan spike F0-02 — catat di `docs/host-capabilities.md`, jangan diakali dengan rewrite global.

## Deploy manual (FTP / File Manager cPanel)

1. Lokal: `pnpm --filter @workspace/tracker build`
2. Salin isi `.next/standalone/` (setelah postbuild memasukkan `.next/static` dan `public`) ke `public_html/aimonitoring/` di hosting, termasuk `server.js` di root folder aplikasi.
3. Pastikan `.env` produksi terisi (`DATABASE_URL` MySQL hosting, `APP_URL`/`AUTH_URL` = `https://firmgraph.com/aimonitoring`, `CRON_SECRET`, `ELMO_ENCRYPTION_KEY`) dan tidak ikut ter-upload dari contoh lokal.
4. Sekali saja per rilis skema: `pnpm db:migrate up` lalu `pnpm db:migrate status` (dari folder aplikasi di hosting bila Node CLI tersedia;alternatifnya impor SQL lewat phpMyAdmin sesuai `apps/tracker/db/README.md`).
5. Restart aplikasi di cPanel → Setup Node.js App.
6. Smoke test: `GET https://firmgraph.com/aimonitoring/api/health` harus `status: "ok"`, dan halaman root `https://firmgraph.com/` tetap normal.

## Cron (cPanel → Cron Jobs, interval minimum 5 menit)

```bash
# Heartbeat: bukti cron hidup, dibaca /api/health sebagai lastCron
cd ~/public_html/aimonitoring && node scripts/cron-heartbeat.ts

# Scheduler/proses batch menyusul di Fase 3 (antrian tabel MySQL, Tech Spec §6)
```

## Implikasi sub-path yang sudah diketahui

- Cookie sesi tidak boleh memakai prefix `__Host-` (syaratnya `Path=/`); pakai `Path=/aimonitoring`.
- Callback OAuth Google persis: `https://firmgraph.com/aimonitoring/api/auth/google/callback`.
- Semua URL absolut di kode/UI harus menyertakan `/aimonitoring`; jangan hardcode root `/`.
