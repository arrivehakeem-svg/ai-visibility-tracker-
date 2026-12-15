-- 001_init.down.sql — rollback 001 (urutan terbalik dari pembuatan, FK-safe).
-- PERINGATAN: menghapus semua tabel tracker. Jangan jalankan di produksi tanpa backup.

DROP TABLE IF EXISTS cache_locks;
DROP TABLE IF EXISTS cache;
DROP TABLE IF EXISTS password_reset_tokens;
DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS failed_jobs;
DROP TABLE IF EXISTS jobs;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS admin_settings;
DROP TABLE IF EXISTS exports;
DROP TABLE IF EXISTS alert_events;
DROP TABLE IF EXISTS alert_rules;
DROP TABLE IF EXISTS visibility_rollups;
DROP TABLE IF EXISTS mentions;
DROP TABLE IF EXISTS run_events;
DROP TABLE IF EXISTS runs;
DROP TABLE IF EXISTS run_batches;
DROP TABLE IF EXISTS competitors;
DROP TABLE IF EXISTS keywords;
DROP TABLE IF EXISTS keyword_clusters;
DROP TABLE IF EXISTS project_members;
DROP TABLE IF EXISTS projects;
DROP TABLE IF EXISTS invitations;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS organizations;
