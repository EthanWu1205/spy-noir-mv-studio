// Actions for Spy-Noir MV Studio. The sample video, beat frames and the
// five-section recipe ship as build-time assets/copy. Stored data is
// Ethan's own creations: the uploaded Figure 1 / reference video and the
// finished MV live in ctx.blobs, their metadata in creation_requests.
// Submitting an upload starts a background Muse task (ctx.agent.spawnTask)
// that generates the MV at the approved level and saves the finished video
// back through saveGenerationResult, where the gallery plays it.

import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { desc, eq } from "drizzle-orm";
import * as schema from "./schema";

const styleEnum = z.enum(["spy-noir-13s", "spy-noir-longer", "new-style"]);
const statusEnum = z.enum(["queued", "generating", "sent", "done", "failed"]);

const MAX_UPLOAD_BYTES = 32 * 1024 * 1024;
const MAX_RESULT_BYTES = 40 * 1024 * 1024;
// Base64 inflates by ~4/3; cap the encoded string a little above the byte cap.
const MAX_BASE64_CHARS = 56_000_000;

const fileInput = z.object({
  dataBase64: z.string().min(1).max(MAX_BASE64_CHARS),
  mimeType: z.string().max(120).default(""),
  fileName: z.string().max(240).default(""),
});

const mediaShape = z.object({
  kind: z.enum(["image", "video"]),
  fileName: z.string(),
  contentType: z.string(),
  sizeBytes: z.number(),
  url: z.string().nullable(),
  blobKey: z.string(),
});

const requestShape = z.object({
  id: z.number(),
  character: z.string(),
  whichCharacter: z.string(),
  notes: z.string(),
  style: styleEnum,
  status: statusEnum,
  keepOutfit: z.boolean(),
  upload: mediaShape.nullable(),
  result: mediaShape.nullable(),
  generationError: z.string(),
  generationAttempts: z.number(),
  completed_at: z.string().nullable(),
  created_at: z.string(),
});

type Row = typeof schema.creationRequests.$inferSelect;

const MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  heic: "image/heic",
  heif: "image/heif",
  avif: "image/avif",
  mp4: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
  m4v: "video/x-m4v",
};

function extOf(fileName: string): string {
  const match = /\.([a-z0-9]{2,5})$/i.exec(fileName.trim());
  return match?.[1]?.toLowerCase() ?? "";
}

function resolveMime(mimeType: string, fileName: string): string {
  const mime = mimeType.trim().toLowerCase();
  if (mime.startsWith("image/") || mime.startsWith("video/")) return mime;
  return MIME_BY_EXT[extOf(fileName)] ?? "";
}

function decodeBase64(dataBase64: string, maxBytes: number): Uint8Array {
  const clean = dataBase64.replace(/\s+/g, "");
  let bin: string;
  try {
    bin = atob(clean);
  } catch {
    throw new Error("That file didn't upload cleanly. Try it again.");
  }
  if (bin.length === 0) throw new Error("That file is empty.");
  if (bin.length > maxBytes) {
    throw new Error(
      `That file is too big (${Math.round(bin.length / 1024 / 1024)} MB). Keep uploads under ${Math.round(maxBytes / 1024 / 1024)} MB.`,
    );
  }
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function safeName(fileName: string, fallback: string): string {
  const base = fileName.split(/[\\/]/).pop()?.trim() ?? "";
  const cleaned = base.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
  return (cleaned || fallback).slice(0, 120);
}

function stamp(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

async function blobUrl(ctx: Ctx, key: string | null): Promise<string | null> {
  if (!key) return null;
  try {
    return await ctx.blobs.getUrl(key);
  } catch {
    return null;
  }
}

async function toShape(ctx: Ctx, row: Row): Promise<z.infer<typeof requestShape>> {
  const upload =
    row.uploadBlobKey && (row.uploadKind === "image" || row.uploadKind === "video")
      ? {
          kind: row.uploadKind,
          fileName: row.uploadFileName,
          contentType: row.uploadContentType,
          sizeBytes: row.uploadSizeBytes,
          url: await blobUrl(ctx, row.uploadBlobKey),
          blobKey: row.uploadBlobKey,
        }
      : null;
  const result = row.resultBlobKey
    ? {
        kind: "video" as const,
        fileName: row.resultFileName,
        contentType: row.resultContentType,
        sizeBytes: row.resultSizeBytes,
        url: await blobUrl(ctx, row.resultBlobKey),
        blobKey: row.resultBlobKey,
      }
    : null;
  return {
    id: row.id,
    character: row.character,
    whichCharacter: row.whichCharacter,
    notes: row.notes,
    style: row.style,
    status: row.status,
    keepOutfit: row.keepOutfit,
    upload,
    result,
    generationError: row.generationError,
    generationAttempts: row.generationAttempts,
    completed_at: row.completedAt ? row.completedAt.toISOString() : null,
    created_at: row.createdAt.toISOString(),
  };
}

// Blob bytes live at blobs/objects/<sha256(key)[0:2]>/<sha256(key)> under the
// space directory. getRequest exposes that path so Muse (chat or the spawned
// generation task) can copy the uploaded file out and work on it.
async function objectPathForKey(key: string | null): Promise<string | null> {
  if (!key) return null;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
  const hex = [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `blobs/objects/${hex.slice(0, 2)}/${hex}`;
}

function generationMessage(ctx: Ctx, row: Row): string {
  return [
    `Generate one finished spy-noir MV for Ethan from an upload in his Spy-Noir MV Studio space (slug: ${ctx.slug}), creation request id ${row.id}. This is the same job you have already done twice at the level he approved (Greninja cut, then the beach-photo woman cut). Match that finish. Do not ship a slideshow, storyboard, or toy version.`,
    ``,
    `1. Fetch the request first: invoke action "getRequest" on slug "${ctx.slug}" with {"id": ${row.id}}. It gives the character name, which character to isolate, keep-outfit choice, notes, style, and the upload's blob key, file name, content type, and objectPath.`,
    `2. Retrieve the uploaded file: copy the bytes at ~/workspace/ts-spaces/${ctx.slug}/<objectPath> to a working file with the original file name/extension (the blob store keeps bytes at blobs/objects/<sha256(blobKey)[0:2]>/<sha256(blobKey)>; if that path is missing, resolve the key through blobs/index.sqlite in the same space directory). That file is Figure 1 (image) or the reference video. If it is a video, extract clear frames for Figure 1 and study its motion/style as the style choice requires.`,
    `3. Read the master prompt in full at ~/workspace/your_files/spy-noir-mv-master-prompt.md and follow its pipeline exactly: isolate the single character (if several are in frame and the request does not say which, stop and save a failure asking which one — never guess), build the character reference sheet first, write the identity lock, translate human beats to the character's anatomy, then generate with the full 0-13s shot timeline, vermilion/ivory/gold palette, offset silhouette, halftone, grain, and the 132 BPM big-band swing audio cue map. Run its contact-sheet QC before delivering; regenerate anything that reads toy-level.`,
    `4. Style choice from the request: "spy-noir-13s" is the exact approved recipe. "spy-noir-longer" keeps the same beats and finish in a longer cut. "new-style" means the upload itself is the style reference: study it first, then recreate that style at the same professional finish with the single locked character. Keep the outfit exactly if keepOutfit is true.`,
    `5. Deliverable: exactly 13.00s for spy-noir-13s, 16:9, at least 1280x720, H.264 MP4 with AAC audio, no text/captions/watermark, single character only. $0 only, publish nothing anywhere.`,
    `6. Save the result back into the space — this is how Ethan gets it: invoke action "saveGenerationResult" on slug "${ctx.slug}" with {"id": ${row.id}, "resultFile": {"$file": "<absolute path to the finished mp4>"}}. The gallery in the space then plays and offers it for download. If generation genuinely fails or you need Ethan's pick of character, invoke the same action with {"id": ${row.id}, "error": "<one short honest reason>"} instead, so the space shows the real state. Call saveGenerationResult exactly once, as your last step.`,
  ].join("\n");
}

async function startGeneration(
  ctx: Ctx,
  row: Row,
): Promise<{ started: boolean; row: Row }> {
  const db = ctx.db<typeof schema>();
  if (!row.uploadBlobKey) {
    throw new Error("This request has no upload yet, so there is nothing to generate from.");
  }
  if (row.status === "generating") return { started: true, row };
  const attempt = row.generationAttempts + 1;
  const spawned = await ctx.agent.spawnTask(generationMessage(ctx, row), {
    expectsAction: "saveGenerationResult",
    dedupeKey: `spy-noir-mv-${row.id}-attempt-${attempt}`,
  });
  if (!spawned.ok) {
    const [updated] = await db
      .update(schema.creationRequests)
      .set({
        status: "queued",
        generationAttempts: attempt,
        generationError: `Couldn't start generation automatically (${spawned.error}). Tap Generate again, or copy the brief into chat.`,
      })
      .where(eq(schema.creationRequests.id, row.id))
      .returning();
    ctx.invalidateQueries();
    return { started: false, row: updated ?? row };
  }
  const [updated] = await db
    .update(schema.creationRequests)
    .set({
      status: "generating",
      generationTaskId: spawned.taskId,
      generationAttempts: attempt,
      generationError: "",
    })
    .where(eq(schema.creationRequests.id, row.id))
    .returning();
  ctx.invalidateQueries();
  return { started: true, row: updated ?? row };
}

// If a generation task died without saving a result, say so honestly instead
// of leaving the card spinning on "generating" forever.
async function refreshGenerating(ctx: Ctx, rows: Row[]): Promise<Row[]> {
  const db = ctx.db<typeof schema>();
  const out: Row[] = [];
  for (const row of rows) {
    if (row.status !== "generating" || !row.generationTaskId) {
      out.push(row);
      continue;
    }
    try {
      const status = await ctx.agent.status(row.generationTaskId);
      if (status.status === "failed" || status.status === "not_found") {
        const [updated] = await db
          .update(schema.creationRequests)
          .set({
            status: "failed",
            generationError:
              status.failureReason?.trim() ||
              "Generation stopped before the video was saved. Tap Generate again.",
          })
          .where(eq(schema.creationRequests.id, row.id))
          .returning();
        out.push(updated ?? row);
        continue;
      }
      if (status.status === "completed" && !row.resultBlobKey) {
        const [updated] = await db
          .update(schema.creationRequests)
          .set({
            status: "failed",
            generationError:
              "Generation finished without saving a video into the space. Tap Generate again.",
          })
          .where(eq(schema.creationRequests.id, row.id))
          .returning();
        out.push(updated ?? row);
        continue;
      }
    } catch {
      // Status is best-effort; a read failure keeps the stored state.
    }
    out.push(row);
  }
  return out;
}

async function loadRow(ctx: Ctx, id: number): Promise<Row> {
  const [row] = await ctx
    .db<typeof schema>()
    .select()
    .from(schema.creationRequests)
    .where(eq(schema.creationRequests.id, id));
  if (!row) throw new Error("That creation is gone already.");
  return row;
}

export const Actions = {
  listRequests: defineAction({
    description:
      "Lists Ethan's spy-noir creations newest first, with upload/result media URLs and live generation status.",
    request: z.object({}),
    response: z.object({ requests: z.array(requestShape) }),
    async handler(ctx) {
      const rows = await ctx
        .db<typeof schema>()
        .select()
        .from(schema.creationRequests)
        .orderBy(desc(schema.creationRequests.id));
      const refreshed = await refreshGenerating(ctx, rows);
      return {
        requests: await Promise.all(refreshed.map((row) => toShape(ctx, row))),
      };
    },
  }),

  getRequest: defineAction({
    description:
      "Gets one spy-noir creation by id, including the upload/result blob keys and on-disk object paths so Muse can retrieve the uploaded file and generate from it.",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({
      request: requestShape,
      uploadObjectPath: z.string().nullable(),
      resultObjectPath: z.string().nullable(),
    }),
    async handler(ctx, args) {
      const row = await loadRow(ctx, args.id);
      return {
        request: await toShape(ctx, row),
        uploadObjectPath: await objectPathForKey(row.uploadBlobKey),
        resultObjectPath: await objectPathForKey(row.resultBlobKey),
      };
    },
  }),

  createWithUpload: defineAction({
    description:
      "Uploads a Figure 1 image or reference video, saves the creation request with the media stored in the space, and starts Muse generating the finished spy-noir MV.",
    request: z.object({
      character: z.string().trim().min(1).max(120),
      whichCharacter: z.string().trim().max(120).default(""),
      notes: z.string().trim().max(1000).default(""),
      style: styleEnum.default("spy-noir-13s"),
      keepOutfit: z.boolean().default(true),
      startGeneration: z.boolean().default(true),
      file: fileInput,
    }),
    response: z.object({
      request: requestShape,
      generationStarted: z.boolean(),
    }),
    async handler(ctx, args) {
      const fileName = safeName(args.file.fileName, "figure-1");
      const contentType = resolveMime(args.file.mimeType, fileName);
      const kind = contentType.startsWith("image/")
        ? ("image" as const)
        : contentType.startsWith("video/")
          ? ("video" as const)
          : null;
      if (!kind) {
        throw new Error("Upload an image (Figure 1) or a video reference.");
      }
      const bytes = decodeBase64(args.file.dataBase64, MAX_UPLOAD_BYTES);
      const blobKey = `uploads/${stamp()}-${fileName}`;
      await ctx.blobs.put(blobKey, bytes, { contentType });
      const db = ctx.db<typeof schema>();
      const [inserted] = await db
        .insert(schema.creationRequests)
        .values({
          character: args.character,
          whichCharacter: args.whichCharacter,
          notes: args.notes,
          style: args.style,
          keepOutfit: args.keepOutfit,
          uploadBlobKey: blobKey,
          uploadFileName: fileName,
          uploadContentType: contentType,
          uploadKind: kind,
          uploadSizeBytes: bytes.length,
        })
        .returning();
      if (!inserted) throw new Error("Couldn't save that upload. Try again.");
      ctx.invalidateQueries();
      if (!args.startGeneration) {
        return { request: await toShape(ctx, inserted), generationStarted: false };
      }
      const { started, row } = await startGeneration(ctx, inserted);
      return { request: await toShape(ctx, row), generationStarted: started };
    },
  }),

  startGeneration: defineAction({
    description:
      "Starts or retries Muse generating the finished MV for a saved upload, using the master prompt pipeline.",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({
      request: requestShape,
      generationStarted: z.boolean(),
    }),
    async handler(ctx, args) {
      const row = await loadRow(ctx, args.id);
      const { started, row: updated } = await startGeneration(ctx, row);
      return { request: await toShape(ctx, updated), generationStarted: started };
    },
  }),

  saveGenerationResult: defineAction({
    description:
      "Saves the finished MV video for a creation (pass resultFile as {\"$file\": \"<path>\"}) so the gallery can play/download it, or records an honest failure with error.",
    request: z.object({
      id: z.number().int().positive(),
      resultFile: fileInput.optional(),
      error: z.string().trim().max(600).optional(),
    }),
    response: z.object({ request: requestShape }),
    async handler(ctx, args) {
      const row = await loadRow(ctx, args.id);
      const db = ctx.db<typeof schema>();
      if (args.error && !args.resultFile) {
        const [updated] = await db
          .update(schema.creationRequests)
          .set({ status: "failed", generationError: args.error })
          .where(eq(schema.creationRequests.id, row.id))
          .returning();
        ctx.invalidateQueries();
        return { request: await toShape(ctx, updated ?? row) };
      }
      if (!args.resultFile) {
        throw new Error("Pass the finished video as resultFile, or an error message.");
      }
      const fileName = safeName(args.resultFile.fileName, "spy-noir-mv.mp4");
      const contentType = resolveMime(args.resultFile.mimeType, fileName);
      if (!contentType.startsWith("video/")) {
        throw new Error("The finished result must be a video file (MP4).");
      }
      const bytes = decodeBase64(args.resultFile.dataBase64, MAX_RESULT_BYTES);
      const blobKey = `results/${stamp()}-${fileName}`;
      await ctx.blobs.put(blobKey, bytes, { contentType });
      if (row.resultBlobKey && row.resultBlobKey !== blobKey) {
        await ctx.blobs.delete(row.resultBlobKey).catch(() => {});
      }
      const [updated] = await db
        .update(schema.creationRequests)
        .set({
          status: "done",
          resultBlobKey: blobKey,
          resultFileName: fileName,
          resultContentType: contentType,
          resultSizeBytes: bytes.length,
          generationError: "",
          completedAt: new Date(),
        })
        .where(eq(schema.creationRequests.id, row.id))
        .returning();
      ctx.invalidateQueries();
      return { request: await toShape(ctx, updated ?? row) };
    },
  }),

  addRequest: defineAction({
    description:
      "Queues a creation without an upload yet: character/reference name, which character if the reference has several, notes, and style choice.",
    request: z.object({
      character: z.string().trim().min(1).max(120),
      whichCharacter: z.string().trim().max(120).default(""),
      notes: z.string().trim().max(1000).default(""),
      style: styleEnum.default("spy-noir-13s"),
      keepOutfit: z.boolean().default(true),
    }),
    response: z.object({ request: requestShape }),
    async handler(ctx, args) {
      const [inserted] = await ctx
        .db<typeof schema>()
        .insert(schema.creationRequests)
        .values({
          character: args.character,
          whichCharacter: args.whichCharacter,
          notes: args.notes,
          style: args.style,
          keepOutfit: args.keepOutfit,
        })
        .returning();
      if (!inserted) throw new Error("Couldn't save that request. Try again.");
      ctx.invalidateQueries();
      return { request: await toShape(ctx, inserted) };
    },
  }),

  setRequestStatus: defineAction({
    description:
      "Moves a creation between queued, generating, sent in chat, done, and failed.",
    request: z.object({ id: z.number().int().positive(), status: statusEnum }),
    response: z.object({ request: requestShape }),
    async handler(ctx, args) {
      const [updated] = await ctx
        .db<typeof schema>()
        .update(schema.creationRequests)
        .set({ status: args.status })
        .where(eq(schema.creationRequests.id, args.id))
        .returning();
      if (!updated) throw new Error("That request is gone already.");
      ctx.invalidateQueries();
      return { request: await toShape(ctx, updated) };
    },
  }),

  deleteRequest: defineAction({
    description: "Removes a creation and its uploaded/result media from the space.",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [row] = await db
        .select()
        .from(schema.creationRequests)
        .where(eq(schema.creationRequests.id, args.id));
      if (row?.uploadBlobKey) await ctx.blobs.delete(row.uploadBlobKey).catch(() => {});
      if (row?.resultBlobKey) await ctx.blobs.delete(row.resultBlobKey).catch(() => {});
      await db
        .delete(schema.creationRequests)
        .where(eq(schema.creationRequests.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
} satisfies ActionsModule;
