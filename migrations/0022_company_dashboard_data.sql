-- Durable per-company V30 dashboard data snapshots.
-- Financial columns, ledger history and closed-day records are stored per company,
-- separately from device-local backups.
CREATE TABLE IF NOT EXISTS daga_company_dashboard_data (
  store_id TEXT PRIMARY KEY REFERENCES daga_stores(id) ON DELETE CASCADE,
  snapshot_json TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version > 0),
  updated_by TEXT REFERENCES daga_accounts(id),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS daga_company_dashboard_data_updated
  ON daga_company_dashboard_data(updated_at);
