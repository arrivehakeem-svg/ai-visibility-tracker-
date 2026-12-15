# Local development

This is a single-tenant, internal fork of Elmo for Tribun. It always runs in
`local` deployment mode: one organization (`tribun`), sign-up restricted to
`@tribunnews.com` accounts, no billing, no multi-tenant cloud/whitelabel modes.

Produksi berjalan di shared hosting cPanel pada `https://firmgraph.com/aimonitoring`
(sub-path `/aimonitoring` di domain utama, bukan subdomain).

## Prerequisites

- Node.js 24.x
- pnpm (`corepack enable` picks up the version pinned in `package.json`)
- MySQL / MariaDB 10.11+ (lokal untuk dev, shared hosting untuk produksi)
- Tidak diperlukan Docker.

## 1. Install dependencies

```sh
pnpm install
```

## 2. Configure environment

```sh
cp .env.example .env
```

Isi minimal:

- `DATABASE_URL` — koneksi MySQL, mis. `mysql://user:pass@localhost:3306/db`
- `BETTER_AUTH_SECRET` — string acak panjang (`openssl rand -base64 32`)
- `ELMO_ENCRYPTION_KEY` — `openssl rand -base64 32`
- `APP_URL` — `https://firmgraph.com/aimonitoring` (produksi) atau `http://localhost:3000` (dev)
- `AUTH_URL` / `NEXTAUTH_URL` — sama dengan `APP_URL`
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` — akun admin pertama yang dibuat `db:seed`
- `CRON_SECRET` — token rahasia untuk memvalidasi pemanggilan cron HTTP

`DATABASE_URL` dan `DEPLOYMENT_MODE` sudah diatur untuk lokal secara default.

## 3. Start MySQL

Jalankan MySQL/MariaDB lokal dan sesuaikan `DATABASE_URL` di `.env` agar
menunjuk ke instance tersebut.

## 4. Run migrations and seed the first admin user

```sh
pnpm --filter @workspace/tracker db:migrate
pnpm --filter @workspace/tracker db:seed
```

`db:seed` idempoten — hanya membuat akun jika database belum punya user, aman
dijalankan ulang. Password user yang sudah ada hanya diganti bila `ROTATE_ADMIN_PASSWORD=true` diset eksplisit (rotasi wajib sebelum produksi; ketik password baru langsung di terminal/cPanel, jangan lewat chat). Lihat `docs/deployment-cpanel.md`.

## 5. Start the app

Pengembangan sehari-hari (hot reload, tidak perlu rebuild per perubahan):

```sh
pnpm --filter @workspace/tracker dev
```

Menjalankan di port 3100 (http://localhost:3100). Untuk simulasi produksi
dengan `basePath=/aimonitoring`, build dulu lalu jalankan:

```sh
pnpm --filter @workspace/tracker build
pnpm --filter @workspace/tracker start
```

## 6. Sign in

Buka http://localhost:3000 (dev) atau https://firmgraph.com/aimonitoring (produksi)
dan sign in dengan `ADMIN_EMAIL` / `ADMIN_PASSWORD` yang diatur di `.env`.
Akun itu menjadi org admin untuk `tribun`. Setiap akun yang dibuat setelahnya
(melalui Google sign-in atau email/password, keduanya terbatas pada
`@tribunnews.com`) bergabung ke organisasi yang sama sebagai member reguler.

## 7. Cron (produksi)

Heartbeat cron saat ini adalah skrip CLI (F0-07), dijalankan cron cPanel tiap 5 menit dari folder aplikasi:

```
node scripts/cron-heartbeat.ts
```

Hasilnya (`logs/cron-heartbeat.json`) dibaca endpoint `GET /aimonitoring/api/health` sebagai `lastCron`. Endpoint HTTP cron terjadwal menyusul pada Fase 3 (scheduler + antrian tabel MySQL, Tech Spec §6); bila dibuat, wajib header `Authorization: Bearer <CRON_SECRET>`.

## Troubleshooting

- **"Only @tribunnews.com accounts may sign up on this instance."** — pendaftaran sengaja dibatasi ke domain itu. Gunakan email `@tribunnews.com`, atau akun yang sudah dibuat admin.
- **`pnpm build` gagal di Windows** — gunakan Git Bash atau WSL, bukan PowerShell, untuk skrip yang memanggil bash.
- **Build standalone** — `next.config.ts` menggunakan `output: "standalone"`; hasil build ada di `.next/standalone/` dan dijalankan oleh `server.js` (untuk Passenger di cPanel).

## 8. Aplikasi tracker v2 (Fase 0)

Aplikasi target produksi ada di `apps/tracker` (Next.js, `basePath=/aimonitoring`, MySQL):

```
pnpm --filter @workspace/tracker dev              # http://localhost:3100/aimonitoring
pnpm --filter @workspace/tracker check-types
pnpm --filter @workspace/tracker test
pnpm --filter @workspace/tracker build            # standalone + salin aset statis
pnpm --filter @workspace/tracker db:migrate up    # migrasi MySQL (apps/tracker/db/)
pnpm --filter @workspace/tracker db:seed          # org tribun + admin + project contoh
```

Health check: `GET /aimonitoring/api/health` (200 hanya bila DB terjangkau; tanpa `DATABASE_URL` balas 503 `unconfigured`). Deploy cPanel: `docs/deployment-cpanel.md`. Catatan skema dan risiko MariaDB yang belum terverifikasi: `apps/tracker/db/README.md`.
