-- Independent app-level administration team; intentionally no company/store memberships.
CREATE TABLE IF NOT EXISTS daga_program_staff (
 id TEXT PRIMARY KEY, display_name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
 program_role TEXT NOT NULL CHECK(program_role IN ('manager','employee')),
 status TEXT NOT NULL DEFAULT 'invited' CHECK(status IN ('invited','active','suspended','deleted')),
 permissions_json TEXT NOT NULL DEFAULT '[]', invite_token_hash TEXT, invite_expires_at TEXT,
 invited_at TEXT, activated_at TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
 created_by TEXT NOT NULL, updated_by TEXT
);
CREATE TABLE IF NOT EXISTS daga_program_staff_sessions (
 id TEXT PRIMARY KEY, staff_id TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE,
 created_at TEXT NOT NULL, expires_at TEXT NOT NULL, last_seen_at TEXT, revoked_at TEXT,
 FOREIGN KEY(staff_id) REFERENCES daga_program_staff(id)
);
CREATE INDEX IF NOT EXISTS idx_daga_program_staff_sessions_token
 ON daga_program_staff_sessions(token_hash,revoked_at,expires_at);

ALTER TABLE daga_program_staff ADD COLUMN password_salt TEXT;
ALTER TABLE daga_program_staff ADD COLUMN password_hash TEXT;
ALTER TABLE daga_program_staff ADD COLUMN password_iterations INTEGER;
