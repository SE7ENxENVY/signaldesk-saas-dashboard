CREATE TABLE workspaces (
  owner_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE projects (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES workspaces(owner_id),
  name TEXT NOT NULL,
  client TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('On track','At risk','Completed')),
  revenue INTEGER NOT NULL CHECK(revenue >= 0),
  updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX projects_owner ON projects(owner_id);
--> statement-breakpoint
CREATE TABLE daily_metrics (
  owner_id TEXT NOT NULL REFERENCES workspaces(owner_id),
  day TEXT NOT NULL,
  revenue INTEGER NOT NULL,
  visitors INTEGER NOT NULL,
  conversions INTEGER NOT NULL,
  active INTEGER NOT NULL,
  PRIMARY KEY(owner_id, day)
);
--> statement-breakpoint
CREATE TABLE rate_limits (
  bucket TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
