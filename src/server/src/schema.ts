import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

// Ethan's spy-noir creations: one row per upload he wants recreated at the
// approved finish level. The uploaded Figure 1 / reference video and the
// finished MV live in ctx.blobs; only their keys and metadata live here.
export const creationRequests = sqliteTable("creation_requests", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  character: text("character").notNull(),
  whichCharacter: text("which_character").notNull().default(""),
  notes: text("notes").notNull().default(""),
  style: text("style", {
    enum: ["spy-noir-13s", "spy-noir-longer", "new-style"],
  })
    .notNull()
    .default("spy-noir-13s"),
  status: text("status", {
    enum: ["queued", "generating", "sent", "done", "failed"],
  })
    .notNull()
    .default("queued"),
  keepOutfit: integer("keep_outfit", { mode: "boolean" })
    .notNull()
    .default(true),
  uploadBlobKey: text("upload_blob_key"),
  uploadFileName: text("upload_file_name").notNull().default(""),
  uploadContentType: text("upload_content_type").notNull().default(""),
  uploadKind: text("upload_kind", { enum: ["", "image", "video"] })
    .notNull()
    .default(""),
  uploadSizeBytes: integer("upload_size_bytes").notNull().default(0),
  resultBlobKey: text("result_blob_key"),
  resultFileName: text("result_file_name").notNull().default(""),
  resultContentType: text("result_content_type").notNull().default(""),
  resultSizeBytes: integer("result_size_bytes").notNull().default(0),
  generationTaskId: text("generation_task_id"),
  generationAttempts: integer("generation_attempts").notNull().default(0),
  generationError: text("generation_error").notNull().default(""),
  completedAt: integer("completed_at", { mode: "timestamp_ms" }),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
