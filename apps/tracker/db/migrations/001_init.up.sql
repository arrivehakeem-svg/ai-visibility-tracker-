-- 001_init.up.sql — AI Visibility Tracker (Profil B, cPanel)
-- Sumber: Tech Spec cPanel v03 §3.2-§3.5 (verbatim, tidak diubah).
-- Engine InnoDB, utf8mb4_unicode_ci, ID ULID CHAR(26), waktu UTC DATETIME(3).
-- Terapkan berurutan: 001_init.up.sql lalu seed (pnpm db:seed).

CREATE TABLE organizations (
    id              CHAR(26) NOT NULL,
    name            VARCHAR(120) NOT NULL,
    slug            VARCHAR(64) NOT NULL,
    settings        JSON NOT NULL,
    created_at      DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at      DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
                        ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_organizations_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE users (
    id                  CHAR(26) NOT NULL,
    organization_id     CHAR(26) NOT NULL,
    email               VARCHAR(190) NOT NULL,
    name                VARCHAR(120) NULL,
    password_hash       VARCHAR(255) NULL,
    image               VARCHAR(500) NULL,
    role                VARCHAR(16) NOT NULL DEFAULT 'viewer',
    status              VARCHAR(16) NOT NULL DEFAULT 'active',
    email_verified_at   DATETIME(3) NULL,
    last_login_at       DATETIME(3) NULL,
    created_at          DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at          DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
                            ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_email (email),
    KEY idx_users_org_role (organization_id, role),
    CONSTRAINT fk_users_org FOREIGN KEY (organization_id)
        REFERENCES organizations (id) ON DELETE CASCADE,
    CONSTRAINT chk_users_role CHECK (role IN ('admin', 'editor', 'viewer')),
    CONSTRAINT chk_users_status CHECK (status IN ('active', 'invited', 'disabled'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Profil A: model User meng-override getAuthPassword() ke kolom password_hash,
-- atau rename kolom menjadi password agar cocok dengan default Laravel.


CREATE TABLE invitations (
    id              CHAR(26) NOT NULL,
    organization_id CHAR(26) NOT NULL,
    email           VARCHAR(190) NOT NULL,
    role            VARCHAR(16) NOT NULL DEFAULT 'viewer',
    token_hash      CHAR(64) NOT NULL,
    invited_by      CHAR(26) NOT NULL,
    expires_at      DATETIME(3) NOT NULL,
    accepted_at     DATETIME(3) NULL,
    created_at      DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_invitations_token (token_hash),
    KEY idx_invitations_email (email),
    CONSTRAINT fk_invitations_org FOREIGN KEY (organization_id)
        REFERENCES organizations (id) ON DELETE CASCADE,
    CONSTRAINT fk_invitations_inviter FOREIGN KEY (invited_by)
        REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT chk_invitations_role CHECK (role IN ('admin', 'editor', 'viewer'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE projects (
    id                          CHAR(26) NOT NULL,
    organization_id             CHAR(26) NOT NULL,
    name                        VARCHAR(160) NOT NULL,
    slug                        VARCHAR(80) NOT NULL,
    description                 TEXT NULL,
    created_by                  CHAR(26) NOT NULL,
    schedule_type               VARCHAR(16) NOT NULL DEFAULT 'daily',
    schedule_time               CHAR(5) NOT NULL DEFAULT '02:00',
    schedule_day                TINYINT UNSIGNED NULL,
    schedule_timezone           VARCHAR(64) NOT NULL DEFAULT 'Asia/Jakarta',
    schedule_enabled            BOOLEAN NOT NULL DEFAULT TRUE,
    next_run_at                 DATETIME(3) NULL,
    enabled_engines             JSON NOT NULL,
    alert_visibility_drop_pct   INT NOT NULL DEFAULT 15,
    alert_lookback_days         INT NOT NULL DEFAULT 7,
    alert_enabled               BOOLEAN NOT NULL DEFAULT TRUE,
    created_at                  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at                  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
                                    ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_projects_org_slug (organization_id, slug),
    KEY idx_projects_due (schedule_enabled, next_run_at),
    KEY idx_projects_created_by (created_by),
    CONSTRAINT fk_projects_org FOREIGN KEY (organization_id)
        REFERENCES organizations (id) ON DELETE CASCADE,
    CONSTRAINT fk_projects_creator FOREIGN KEY (created_by)
        REFERENCES users (id) ON DELETE RESTRICT,
    CONSTRAINT chk_projects_schedule CHECK (schedule_type IN ('daily', 'weekly', 'manual')),
    CONSTRAINT chk_projects_time CHECK (schedule_time REGEXP '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
    CONSTRAINT chk_projects_day CHECK (schedule_day IS NULL OR schedule_day BETWEEN 1 AND 7)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Jika versi MySQL/MariaDB tidak mendukung REGEXP di CHECK,
-- validasi format HH:MM dilakukan di aplikasi.


CREATE TABLE project_members (
    project_id  CHAR(26) NOT NULL,
    user_id     CHAR(26) NOT NULL,
    role        VARCHAR(16) NOT NULL DEFAULT 'editor',
    created_at  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (project_id, user_id),
    KEY idx_project_members_user (user_id),
    CONSTRAINT fk_project_members_project FOREIGN KEY (project_id)
        REFERENCES projects (id) ON DELETE CASCADE,
    CONSTRAINT fk_project_members_user FOREIGN KEY (user_id)
        REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT chk_project_members_role CHECK (role IN ('editor', 'viewer'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE keyword_clusters (
    id                  CHAR(26) NOT NULL,
    project_id          CHAR(26) NOT NULL,
    name                VARCHAR(120) NOT NULL,
    description         TEXT NULL,
    centroid_embedding  JSON NULL,
    created_at          DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY idx_clusters_project (project_id),
    CONSTRAINT fk_clusters_project FOREIGN KEY (project_id)
        REFERENCES projects (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE keywords (
    id                CHAR(26) NOT NULL,
    project_id        CHAR(26) NOT NULL,
    keyword           VARCHAR(255) NOT NULL,
    volume            INT NULL,
    difficulty        INT NULL,
    intent            VARCHAR(24) NULL,
    target_url        VARCHAR(1000) NULL,
    tags              JSON NOT NULL,
    cluster_id        CHAR(26) NULL,
    cluster_name      VARCHAR(120) NULL,
    prompt_templates  JSON NOT NULL,
    enabled           BOOLEAN NOT NULL DEFAULT TRUE,
    created_at        DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at        DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
                          ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_keywords_project_keyword (project_id, keyword),
    KEY idx_keywords_cluster (project_id, cluster_id),
    KEY idx_keywords_enabled (project_id, enabled),
    CONSTRAINT fk_keywords_project FOREIGN KEY (project_id)
        REFERENCES projects (id) ON DELETE CASCADE,
    CONSTRAINT fk_keywords_cluster FOREIGN KEY (cluster_id)
        REFERENCES keyword_clusters (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE competitors (
    id          CHAR(26) NOT NULL,
    project_id  CHAR(26) NOT NULL,
    name        VARCHAR(160) NOT NULL,
    website     VARCHAR(255) NULL,
    aliases     JSON NOT NULL,
    is_primary  BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_competitors_project_name (project_id, name),
    CONSTRAINT fk_competitors_project FOREIGN KEY (project_id)
        REFERENCES projects (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE run_batches (
    id              CHAR(26) NOT NULL,
    project_id      CHAR(26) NOT NULL,
    trigger_type    VARCHAR(16) NOT NULL,
    triggered_by    CHAR(26) NULL,
    status          VARCHAR(16) NOT NULL DEFAULT 'pending',
    total_jobs      INT NOT NULL DEFAULT 0,
    completed_jobs  INT NOT NULL DEFAULT 0,
    failed_jobs     INT NOT NULL DEFAULT 0,
    started_at      DATETIME(3) NULL,
    completed_at    DATETIME(3) NULL,
    created_at      DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY idx_batches_project_created (project_id, created_at),
    KEY idx_batches_status (status),
    CONSTRAINT fk_batches_project FOREIGN KEY (project_id)
        REFERENCES projects (id) ON DELETE CASCADE,
    CONSTRAINT chk_batches_trigger CHECK (trigger_type IN ('scheduled', 'manual')),
    CONSTRAINT chk_batches_status CHECK (status IN ('pending', 'running', 'completed', 'partial', 'failed'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE runs (
    id                CHAR(26) NOT NULL,
    batch_id          CHAR(26) NOT NULL,
    project_id        CHAR(26) NOT NULL,
    keyword_id        CHAR(26) NOT NULL,
    engine            VARCHAR(32) NOT NULL,
    model             VARCHAR(80) NULL,
    prompt            TEXT NOT NULL,
    country           CHAR(2) NOT NULL DEFAULT 'ID',
    language          VARCHAR(5) NOT NULL DEFAULT 'id',
    raw_answer        MEDIUMTEXT NULL,
    raw_html          MEDIUMTEXT NULL,
    citations         JSON NOT NULL,
    fan_out_queries   JSON NOT NULL,
    status            VARCHAR(16) NOT NULL DEFAULT 'pending',
    error_message     TEXT NULL,
    started_at        DATETIME(3) NULL,
    completed_at      DATETIME(3) NULL,
    created_at        DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_runs_batch_keyword_engine (batch_id, keyword_id, engine),
    KEY idx_runs_project_engine_started (project_id, engine, started_at),
    KEY idx_runs_keyword_started (keyword_id, started_at),
    KEY idx_runs_status (status),
    CONSTRAINT fk_runs_batch FOREIGN KEY (batch_id)
        REFERENCES run_batches (id) ON DELETE CASCADE,
    CONSTRAINT fk_runs_project FOREIGN KEY (project_id)
        REFERENCES projects (id) ON DELETE CASCADE,
    CONSTRAINT fk_runs_keyword FOREIGN KEY (keyword_id)
        REFERENCES keywords (id) ON DELETE CASCADE,
    CONSTRAINT chk_runs_engine CHECK (engine IN
        ('google_ai_overviews', 'perplexity', 'chatgpt', 'copilot')),
    CONSTRAINT chk_runs_status CHECK (status IN
        ('pending', 'running', 'completed', 'failed', 'cancelled'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE run_events (
    id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    batch_id    CHAR(26) NOT NULL,
    run_id      CHAR(26) NULL,
    engine      VARCHAR(32) NULL,
    level       VARCHAR(12) NOT NULL DEFAULT 'info',
    event       VARCHAR(40) NOT NULL,
    message     TEXT NULL,
    payload     JSON NULL,
    created_at  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY idx_run_events_batch (batch_id, id),
    KEY idx_run_events_run (run_id, id),
    CONSTRAINT fk_run_events_batch FOREIGN KEY (batch_id)
        REFERENCES run_batches (id) ON DELETE CASCADE,
    CONSTRAINT fk_run_events_run FOREIGN KEY (run_id)
        REFERENCES runs (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE mentions (
    id                  CHAR(26) NOT NULL,
    run_id              CHAR(26) NOT NULL,
    brand_id            VARCHAR(64) NOT NULL,
    brand_type          VARCHAR(24) NOT NULL,
    mentioned           BOOLEAN NOT NULL,
    sentiment           VARCHAR(16) NULL,
    sentiment_score     INT NULL,
    position            INT NULL,
    evidence_span       TEXT NULL,
    confidence          DOUBLE NULL,
    judge_model         VARCHAR(120) NOT NULL,
    judge_prompt_hash   CHAR(64) NULL,
    created_at          DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY idx_mentions_run_brand (run_id, brand_id),
    CONSTRAINT fk_mentions_run FOREIGN KEY (run_id)
        REFERENCES runs (id) ON DELETE CASCADE,
    CONSTRAINT chk_mentions_brand_type CHECK (brand_type IN ('project_brand', 'competitor')),
    CONSTRAINT chk_mentions_sentiment CHECK (sentiment IS NULL OR sentiment IN
        ('positive', 'neutral', 'mixed', 'negative'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE visibility_rollups (
    id                    CHAR(26) NOT NULL,
    rollup_key            VARCHAR(160) NOT NULL,
    project_id            CHAR(26) NOT NULL,
    keyword_id            CHAR(26) NULL,
    engine                VARCHAR(32) NOT NULL,
    competitor_id         CHAR(26) NULL,
    bucket_date           DATE NOT NULL,
    period                VARCHAR(12) NOT NULL,
    runs_count            INT NOT NULL DEFAULT 0,
    mentions_count        INT NOT NULL DEFAULT 0,
    visibility_pct        DOUBLE NOT NULL DEFAULT 0,
    avg_sentiment_score   DOUBLE NOT NULL DEFAULT 0,
    avg_position          DOUBLE NOT NULL DEFAULT 0,
    top_citations         JSON NOT NULL,
    updated_at            DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
                              ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_rollups_key (rollup_key),
    KEY idx_rollups_project_date (project_id, bucket_date, period),
    KEY idx_rollups_keyword_date (keyword_id, bucket_date),
    CONSTRAINT fk_rollups_project FOREIGN KEY (project_id)
        REFERENCES projects (id) ON DELETE CASCADE,
    CONSTRAINT fk_rollups_keyword FOREIGN KEY (keyword_id)
        REFERENCES keywords (id) ON DELETE CASCADE,
    CONSTRAINT fk_rollups_competitor FOREIGN KEY (competitor_id)
        REFERENCES competitors (id) ON DELETE CASCADE,
    CONSTRAINT chk_rollups_period CHECK (period IN ('daily', 'weekly', 'monthly'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE alert_rules (
    id                  CHAR(26) NOT NULL,
    project_id          CHAR(26) NOT NULL,
    name                VARCHAR(160) NOT NULL,
    metric              VARCHAR(32) NOT NULL,
    condition_type      VARCHAR(24) NOT NULL,
    threshold           DOUBLE NOT NULL,
    lookback_days       INT NOT NULL DEFAULT 7,
    engines             JSON NOT NULL,
    keywords            JSON NOT NULL,
    enabled             BOOLEAN NOT NULL DEFAULT TRUE,
    notify_in_app       BOOLEAN NOT NULL DEFAULT TRUE,
    notify_email        BOOLEAN NOT NULL DEFAULT TRUE,
    email_recipients    JSON NOT NULL,
    created_at          DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at          DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
                            ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY idx_alert_rules_project (project_id, enabled),
    CONSTRAINT fk_alert_rules_project FOREIGN KEY (project_id)
        REFERENCES projects (id) ON DELETE CASCADE,
    CONSTRAINT chk_alert_metric CHECK (metric IN
        ('visibility_pct', 'sentiment_score', 'avg_position')),
    CONSTRAINT chk_alert_condition CHECK (condition_type IN
        ('drop_pct', 'below_threshold', 'above_threshold'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE alert_events (
    id                CHAR(26) NOT NULL,
    rule_id           CHAR(26) NOT NULL,
    project_id        CHAR(26) NOT NULL,
    keyword_id        CHAR(26) NULL,
    engine            VARCHAR(32) NULL,
    current_value     DOUBLE NOT NULL,
    previous_value    DOUBLE NOT NULL,
    triggered_at      DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    acknowledged      BOOLEAN NOT NULL DEFAULT FALSE,
    acknowledged_by   CHAR(26) NULL,
    acknowledged_at   DATETIME(3) NULL,
    PRIMARY KEY (id),
    KEY idx_alert_events_project (project_id, triggered_at),
    KEY idx_alert_events_unack (project_id, acknowledged, triggered_at),
    CONSTRAINT fk_alert_events_rule FOREIGN KEY (rule_id)
        REFERENCES alert_rules (id) ON DELETE CASCADE,
    CONSTRAINT fk_alert_events_project FOREIGN KEY (project_id)
        REFERENCES projects (id) ON DELETE CASCADE,
    CONSTRAINT fk_alert_events_keyword FOREIGN KEY (keyword_id)
        REFERENCES keywords (id) ON DELETE SET NULL,
    CONSTRAINT fk_alert_events_user FOREIGN KEY (acknowledged_by)
        REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE exports (
    id              CHAR(26) NOT NULL,
    project_id      CHAR(26) NOT NULL,
    user_id         CHAR(26) NOT NULL,
    export_type     VARCHAR(24) NOT NULL,
    format          VARCHAR(8) NOT NULL DEFAULT 'csv',
    status          VARCHAR(16) NOT NULL DEFAULT 'pending',
    file_path       VARCHAR(500) NULL,
    file_size       BIGINT UNSIGNED NULL,
    filters         JSON NOT NULL,
    scheduled       BOOLEAN NOT NULL DEFAULT FALSE,
    schedule_cron   VARCHAR(64) NULL,
    created_at      DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    completed_at    DATETIME(3) NULL,
    PRIMARY KEY (id),
    KEY idx_exports_user_created (user_id, created_at),
    KEY idx_exports_project_created (project_id, created_at),
    KEY idx_exports_status (status),
    CONSTRAINT fk_exports_project FOREIGN KEY (project_id)
        REFERENCES projects (id) ON DELETE CASCADE,
    CONSTRAINT fk_exports_user FOREIGN KEY (user_id)
        REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT chk_exports_type CHECK (export_type IN ('raw_runs', 'summary', 'report')),
    CONSTRAINT chk_exports_format CHECK (format IN ('csv', 'xlsx')),
    CONSTRAINT chk_exports_status CHECK (status IN
        ('pending', 'processing', 'completed', 'failed'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE admin_settings (
    setting_key       VARCHAR(64) NOT NULL,
    value_encrypted   TEXT NOT NULL,
    description       VARCHAR(255) NULL,
    updated_at        DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
                          ON UPDATE CURRENT_TIMESTAMP(3),
    updated_by        CHAR(26) NULL,
    PRIMARY KEY (setting_key),
    CONSTRAINT fk_admin_settings_user FOREIGN KEY (updated_by)
        REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE audit_logs (
    id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    actor_id      CHAR(26) NULL,
    action        VARCHAR(64) NOT NULL,
    entity_type   VARCHAR(64) NULL,
    entity_id     VARCHAR(64) NULL,
    before_json   JSON NULL,
    after_json    JSON NULL,
    ip_address    VARCHAR(45) NULL,
    user_agent    VARCHAR(255) NULL,
    created_at    DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY idx_audit_actor (actor_id, created_at),
    KEY idx_audit_entity (entity_type, entity_id, created_at),
    CONSTRAINT fk_audit_actor FOREIGN KEY (actor_id)
        REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE notifications (
    id          CHAR(26) NOT NULL,
    user_id     CHAR(26) NOT NULL,
    notif_type  VARCHAR(32) NOT NULL,
    title       VARCHAR(160) NOT NULL,
    body        TEXT NULL,
    link        VARCHAR(500) NULL,
    read_at     DATETIME(3) NULL,
    created_at  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY idx_notifications_user (user_id, read_at, created_at),
    CONSTRAINT fk_notifications_user FOREIGN KEY (user_id)
        REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE jobs (
    id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    queue         VARCHAR(255) NOT NULL,
    payload       LONGTEXT NOT NULL,
    attempts      TINYINT UNSIGNED NOT NULL,
    reserved_at   INT UNSIGNED NULL,
    available_at  INT UNSIGNED NOT NULL,
    created_at    INT UNSIGNED NOT NULL,
    PRIMARY KEY (id),
    KEY jobs_queue_index (queue)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE failed_jobs (
    id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    uuid        VARCHAR(255) NOT NULL,
    connection  TEXT NOT NULL,
    queue       TEXT NOT NULL,
    payload     LONGTEXT NOT NULL,
    exception   LONGTEXT NOT NULL,
    failed_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY failed_jobs_uuid_unique (uuid)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE sessions (
    id             VARCHAR(255) NOT NULL,
    user_id        CHAR(26) NULL,
    ip_address     VARCHAR(45) NULL,
    user_agent     TEXT NULL,
    payload        LONGTEXT NOT NULL,
    last_activity  INT NOT NULL,
    PRIMARY KEY (id),
    KEY sessions_user_id_index (user_id),
    KEY sessions_last_activity_index (last_activity)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE password_reset_tokens (
    email       VARCHAR(190) NOT NULL,
    token       VARCHAR(255) NOT NULL,
    created_at  TIMESTAMP NULL,
    PRIMARY KEY (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE cache (
    `key`       VARCHAR(255) NOT NULL,
    `value`     MEDIUMTEXT NOT NULL,
    expiration  INT NOT NULL,
    PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE cache_locks (
    `key`       VARCHAR(255) NOT NULL,
    owner       VARCHAR(255) NOT NULL,
    expiration  INT NOT NULL,
    PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

