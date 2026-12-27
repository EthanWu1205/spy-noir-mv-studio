ALTER TABLE creation_requests ADD COLUMN keep_outfit integer NOT NULL DEFAULT 1;
--> statement-breakpoint
ALTER TABLE creation_requests ADD COLUMN upload_blob_key text;
--> statement-breakpoint
ALTER TABLE creation_requests ADD COLUMN upload_file_name text NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE creation_requests ADD COLUMN upload_content_type text NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE creation_requests ADD COLUMN upload_kind text NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE creation_requests ADD COLUMN upload_size_bytes integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE creation_requests ADD COLUMN result_blob_key text;
--> statement-breakpoint
ALTER TABLE creation_requests ADD COLUMN result_file_name text NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE creation_requests ADD COLUMN result_content_type text NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE creation_requests ADD COLUMN result_size_bytes integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE creation_requests ADD COLUMN generation_task_id text;
--> statement-breakpoint
ALTER TABLE creation_requests ADD COLUMN generation_attempts integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE creation_requests ADD COLUMN generation_error text NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE creation_requests ADD COLUMN completed_at integer;
