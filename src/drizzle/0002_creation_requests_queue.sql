DROP TABLE entries;
--> statement-breakpoint
DROP TABLE entry_details;
--> statement-breakpoint
CREATE TABLE creation_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  character TEXT NOT NULL,
  which_character TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  style TEXT NOT NULL DEFAULT 'spy-noir-13s',
  status TEXT NOT NULL DEFAULT 'queued',
  created_at INTEGER NOT NULL
);
