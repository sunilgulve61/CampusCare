CREATE TABLE reports (
  id TEXT PRIMARY KEY,
  tracking_number TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN (
    'Electrical', 'Plumbing', 'HVAC', 'Carpentry',
    'IT & Network', 'Sanitation', 'Security & Safety', 'Furniture'
  )),
  description TEXT NOT NULL,
  location TEXT NOT NULL,
  building_zone TEXT NOT NULL,
  priority TEXT NOT NULL CHECK (priority IN ('Low', 'Medium', 'High')),
  status TEXT NOT NULL CHECK (status IN ('Pending', 'Assigned', 'In Progress', 'Solved', 'Closed')),
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  reporter_id TEXT NOT NULL REFERENCES users(id),
  reporter_name TEXT NOT NULL,
  reporter_email TEXT NOT NULL,
  assigned_department_id TEXT REFERENCES departments(id),
  assigned_staff_id TEXT REFERENCES users(id),
  sla_hours_remaining INTEGER,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;

CREATE INDEX idx_reports_reporter_id ON reports(reporter_id);
CREATE INDEX idx_reports_assigned_dept ON reports(assigned_department_id);
CREATE INDEX idx_reports_assigned_staff ON reports(assigned_staff_id);
CREATE INDEX idx_reports_status ON reports(status);
CREATE INDEX idx_reports_created_at ON reports(created_at DESC);

CREATE TABLE report_status_history (
  id TEXT PRIMARY KEY,
  report_id TEXT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('Pending', 'Assigned', 'In Progress', 'Solved', 'Closed')),
  timestamp TEXT NOT NULL,
  actor_id TEXT REFERENCES users(id),
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL CHECK (actor_role IN ('student', 'staff', 'admin')),
  note TEXT NOT NULL
) STRICT;

CREATE INDEX idx_report_history_report_id ON report_status_history(report_id, timestamp ASC);

CREATE TABLE report_comments (
  id TEXT PRIMARY KEY,
  report_id TEXT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  author_id TEXT REFERENCES users(id),
  author_name TEXT NOT NULL,
  author_initials TEXT NOT NULL,
  author_role TEXT NOT NULL CHECK (author_role IN ('student', 'staff', 'admin')),
  timestamp TEXT NOT NULL,
  message TEXT NOT NULL,
  is_internal INTEGER NOT NULL DEFAULT 0 CHECK (is_internal IN (0, 1)),
  attachment_name TEXT
) STRICT;

CREATE INDEX idx_report_comments_report_id ON report_comments(report_id, timestamp ASC);

CREATE TABLE report_photos (
  id TEXT PRIMARY KEY,
  report_id TEXT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  data_url TEXT NOT NULL,
  uploaded_at TEXT NOT NULL,
  stage TEXT NOT NULL CHECK (stage IN ('report', 'completion'))
) STRICT;

CREATE INDEX idx_report_photos_report_id ON report_photos(report_id);
