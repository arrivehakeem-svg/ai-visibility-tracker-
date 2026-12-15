-- 002_indexes.check.sql — verifikasi index wajib Tech Spec §3.6 (BUKAN migrasi).
-- Semua index §3.6 sudah dibuat inline di 001_init.up.sql; file ini hanya
-- memeriksa katalog INFORMATION_SCHEMA setelah migrasi jalan.
-- Jalankan manual (mysql CLI / phpMyAdmin) setelah `pnpm db:migrate up`.
-- Hasil yang diharapkan: 8 baris index wajib dari tabel §3.6.

SELECT TABLE_NAME, INDEX_NAME, GROUP_CONCAT(COLUMN_NAME ORDER BY SEQ_IN_INDEX) AS columns_in_index
FROM INFORMATION_SCHEMA.STATISTICS
WHERE TABLE_SCHEMA = DATABASE()
  AND (
    (TABLE_NAME = 'projects'               AND INDEX_NAME = 'idx_projects_due')
    OR (TABLE_NAME = 'runs'                AND INDEX_NAME = 'uq_runs_batch_keyword_engine')
    OR (TABLE_NAME = 'runs'                AND INDEX_NAME = 'idx_runs_project_engine_started')
    OR (TABLE_NAME = 'run_events'          AND INDEX_NAME = 'idx_run_events_run')
    OR (TABLE_NAME = 'visibility_rollups'  AND INDEX_NAME = 'idx_rollups_project_date')
    OR (TABLE_NAME = 'visibility_rollups'  AND INDEX_NAME = 'uq_rollups_key')
    OR (TABLE_NAME = 'alert_events'        AND INDEX_NAME = 'idx_alert_events_unack')
    OR (TABLE_NAME = 'jobs'                AND INDEX_NAME = 'jobs_queue_index')
  )
GROUP BY TABLE_NAME, INDEX_NAME
ORDER BY TABLE_NAME, INDEX_NAME;
