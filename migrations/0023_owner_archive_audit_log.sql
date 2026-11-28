-- Allow owner audit events to be hidden from the active list without deleting history.
ALTER TABLE daga_audit_log ADD COLUMN owner_archived_at TEXT;
CREATE INDEX IF NOT EXISTS idx_daga_audit_owner_visible ON daga_audit_log(owner_archived_at,created_at);
