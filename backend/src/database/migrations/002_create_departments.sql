CREATE TABLE departments (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE,
  short_name TEXT NOT NULL,
  lead_name TEXT NOT NULL,
  extension TEXT NOT NULL DEFAULT '',
  dispatch_email TEXT NOT NULL,
  staff_count INTEGER NOT NULL DEFAULT 1 CHECK (staff_count >= 1),
  workload_threshold INTEGER NOT NULL DEFAULT 12 CHECK (workload_threshold >= 1),
  avg_resolve_hours REAL NOT NULL DEFAULT 12.0 CHECK (avg_resolve_hours >= 0),
  categories_json TEXT NOT NULL DEFAULT '[]',
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;

CREATE INDEX idx_departments_is_active ON departments(is_active);

CREATE TABLE workload_policy (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  default_ticket_ceiling INTEGER NOT NULL DEFAULT 12 CHECK (default_ticket_ceiling >= 1 AND default_ticket_ceiling <= 100),
  auto_escalation_rule TEXT NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;
