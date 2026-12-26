import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim, fileToBase64 } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";

const sampleVideo = new URL("./assets/placeholder.svg", import.meta.url).href;
const poster = new URL("./assets/placeholder.svg", import.meta.url).href;
const figure1 = new URL("./assets/placeholder.svg", import.meta.url).href;
const beat07 = new URL("./assets/placeholder.svg", import.meta.url).href;
const beat18 = new URL("./assets/placeholder.svg", import.meta.url).href;
const beat27 = new URL("./assets/placeholder.svg", import.meta.url).href;
const beat36 = new URL("./assets/placeholder.svg", import.meta.url).href;
const beat54 = new URL("./assets/placeholder.svg", import.meta.url).href;
const beat70 = new URL("./assets/placeholder.svg", import.meta.url).href;
const beat78 = new URL("./assets/placeholder.svg", import.meta.url).href;
const beat88 = new URL("./assets/placeholder.svg", import.meta.url).href;
const beat104 = new URL("./assets/placeholder.svg", import.meta.url).href;
const beat124 = new URL("./assets/placeholder.svg", import.meta.url).href;

const FIELDS = actionFields<typeof Actions>();
type CreationRequest = ApiResponse<typeof api, "listRequests">["requests"][number];
type StyleChoice = CreationRequest["style"];
type Status = CreationRequest["status"];

const STYLE_LABELS: Record<StyleChoice, string> = {
  "spy-noir-13s": "Spy-Noir 13s — exact recipe",
  "spy-noir-longer": "Spy-Noir, longer cut",
  "new-style": "New style from my upload",
};

const STATUS_LABELS: Record<Status, string> = {
  queued: "Queued",
  generating: "Generating",
  sent: "Sent in chat",
  done: "Done",
  failed: "Failed",
};

const INPUT_CLASS =
  "w-full rounded-[var(--radius)] border border-[var(--border)] bg-[#171008] px-3 py-2.5 text-base text-[var(--text)] placeholder:text-[#8a795c] focus:border-[var(--gold)] focus:outline-none";
const LABEL_CLASS = "block text-sm font-medium text-[var(--ivory)]";
const HINT_CLASS = "mt-1 text-xs leading-5 text-[var(--dim)]";

function formatBytes(bytes: number): string {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function briefFor(r: CreationRequest): string {
  return [
    `Make this at the spy-noir level. Style: ${STYLE_LABELS[r.style]}.`,
    `Character / reference: ${r.character}`,
    r.whichCharacter ? `Which character: ${r.whichCharacter}` : null,
    `Keep outfit: ${r.keepOutfit ? "yes, exactly" : "no, change it"}`,
    r.notes ? `Notes: ${r.notes}` : null,
    r.upload
      ? `The upload (${r.upload.fileName}) is saved in the Spy-Noir MV Studio space as creation request ${r.id}. Fetch it with getRequest, generate following ~/workspace/your_files/spy-noir-mv-master-prompt.md, then save the finished MP4 back with saveGenerationResult so it lands in the gallery.`
      : `Figure 1 is attached. Single character only, locked to Figure 1.`,
    r.style === "new-style"
      ? `The upload is the style reference — study it first, then recreate at that finish.`
      : `Exact recipe: 13s, 16:9, 2-frame hold, vermilion/ivory/gold, offset silhouette, halftone eye, 132 BPM swing, same beat timings. Adapt human beats to the character, keep every timing.`,
  ]
    .filter(Boolean)
    .join("\n");
}

type Beat = {
  range: string;
  start: number;
  end: number;
  title: string;
  desc: string;
  frame: string;
};

const BEATS: Beat[] = [
  { range: "0.00–1.36", start: 0, end: 1.36, title: "Ivory. Half-open eye.", desc: "Huge shoulder over the mouth, nose pointing left. Sideways gaze at you, then the camera pans around the shoulder and freezes. Sneer. Deep red-brown offset image slides left behind the head.", frame: beat07 },
  { range: "1.36–2.27", start: 1.36, end: 2.27, title: "Hard cut. Blood red.", desc: "Full body on the right, back to camera, chin over the shoulder looking back. 85% of frame height. Black shadow stretches left along the ground.", frame: beat18 },
  { range: "2.27–3.18", start: 2.27, end: 3.18, title: "Follow the shadow.", desc: "Camera rides the shadow down to the shoes, glides up the back, around the shoulder, freezes on a tight left close-up. The shadow is a diagonal slit.", frame: beat27 },
  { range: "3.18–4.55", start: 3.18, end: 4.55, title: "The 8° split.", desc: "Left 40%: black silhouette, red offset behind it. Right 60%: one huge halftone eye on ivory. At 3.86 the ivory flips deep red, iris keeps its color. 4.32, zoom into the iris.", frame: beat36 },
  { range: "4.55–6.36", start: 4.55, end: 6.36, title: "Three-quarter sly face.", desc: "Full color. Face 30° left, pupils tilted 27° up-right, chin down, eyelids droopy, one brow raised, one mouth corner curls. Gold pattern slides behind the hair. Push in on the teeth.", frame: beat54 },
  { range: "6.36–7.50", start: 6.36, end: 7.5, title: "Burgundy profile.", desc: "Pure left profile slides in from the right. Hair, clothes, shoulders merge into one burgundy silhouette; ivory face and fingers in ink lines. 6.60 the background goes brighter red, gold offset at nose, lips, chin. Fingertips slide chin to cheek to ear.", frame: beat70 },
  { range: "7.50–8.00", start: 7.5, end: 8.0, title: "Blink. Full color back.", desc: "Same composition, hand still on cheek. Hair and clothing detail return, red background and gold offset stay. One gentle blink.", frame: beat78 },
  { range: "8.00–9.55", start: 8.0, end: 9.55, title: "Hand passes the lens.", desc: "Ivory tone. Stretched fingers fill the right and bottom of frame, one sharp eye in the gap on the left. Over the knuckles, smile relaxes, gaze drops, camera scans down the forearm to the ground.", frame: beat88 },
  { range: "9.55–11.36", start: 9.55, end: 11.36, title: "Silhouette, then the kick.", desc: "Black silhouette on ivory, frame flips once, color returns. 90° scan at ankle height, ceiling beams of shadow. 11.05: foot kicks at the camera, sole fills the whole frame on impact.", frame: beat104 },
  { range: "11.36–13.00", start: 11.36, end: 13.0, title: "Knocked back. Ceiling POV.", desc: "Camera tilts back and bounces. Gray ceiling, then he enters top-right at 12.05. One narrow beam of light on the eyes, gaze down, head tilt, sly smile to the last frame.", frame: beat124 },
];

const AUDIO_HITS: Array<[string, string]> = [
  ["0.00", "132 BPM big-band swing. Brass duet, rising alto sax."],
  ["3.83", "Blues alto sax over soft bass and cymbals."],
  ["6.36", "Snare roll."],
  ["6.73", "Full band in."],
  ["8.45", "Melody returns."],
  ["11.36", "Brass + bass drum hit, deep rumble. Runs to the last frame, no ducking, no speed change."],
];

const SECTIONS: Array<{ numeral: string; title: string; body: string }> = [
  {
    numeral: "I",
    title: "The look & the camera",
    body: `A 13-second, 16:9 hand-drawn animation MV. "2-frame hold" frame rate (every two frames the same), switching to "1-frame hold" for fast movement. Single character. Strictly reference the facial features, eyelids, pupils, iris color, hairstyle, body structure, body shape, clothing, patterns, accessories and overall style of "Figure 1". No text, no storyline, no dance.

1970s spy film title-card style, 35mm color noir texture. Fine dynamic grain over the whole frame. Narrow, gap-like lighting, harsh black shadows. Palette: bright vermilion, warm ivory, antique gold. Optical matte work. Behind the subject, an "offset image" — a solid silhouette matching the pose, facial features hidden. Watch the direction the frame moves.

The camera moves wildly, quiet playfulness underneath. Gaze goes first; hair and clothing lag behind. Feet stay grounded until the kick. 14mm wide-angle, exaggerating shoulders, hands and shoes. Pupils sharp, facial contours stable. Camera pushes to the foreground edge for strong parallax. Movement stops abruptly, freezing crisp and sharp.`,
  },
  {
    numeral: "II",
    title: "0.00–4.55s — eye, red room, the split",
    body: `0–1.36s | Ivory background. Dim light, a half-opened eye revealed, huge shoulder covering the lips. Nose tip always pointing left. Gaze looks sideways at the audience, camera pans around the shoulder and freezes on the gaze. Sideways glance held, a hint of a sneer at the mouth corner. Behind the head, a deep reddish-brown offset image slides left.

1.36–2.27s | Hard cut to a panoramic shot, blood-red background. Camera freezes two frames. Whole body on the right, back to camera, chin crossing over the shoulder to look back. Character occupies 85% of frame height, clear space above head and below feet. Black shadow extends left along the ground; the shadow's head outline matches the background offset image.

2.27–3.18s | Camera follows the shadow to the shoes, glides quickly up the back, around the shoulder, freezes on a tight close-up of the left side. The shadow forms a diagonal slit.

3.18–4.55s | The slit opens into a long area tilted 8° on black. Frame split left/right by a thin black line. Left (40%): pure black half-body silhouette, red offset image behind. Right (60%): a huge opened eye, black halftone on ivory, fine dot pattern. At 3.86s the two ivory areas instantly turn deep red, skin included; black outline and the iris's original color stay. At 4.32s the camera zooms into the iris.`,
  },
  {
    numeral: "III",
    title: "4.55–7.50s — sly face, burgundy profile",
    body: `4.55–6.36s | Full-color frame, the same pair of eyes. Frame pulls back, sightline wraps around the iris; then the other eye, lips and shoulders appear bottom-left. Frozen three-quarter view, face turned 30° left, pupils tilted 27° up-right. Chin slightly lowered, eyelids droopy, gaze up at the camera. One eyebrow raised; a moment later one mouth corner curls. Ivory face blends into the black background at an angle; gold pattern slides left behind the hair. Camera pushes in on a row of teeth.

6.36–7.50s | Strong edit to a pure left profile, sliding into the black background from the right. Hair, accessories, clothing and shoulders merge into a deep burgundy silhouette, no internal detail. Ivory face and fingers outlined in delicate ink lines, sly smile, irises keep their original color. At 6.60s the background suddenly turns brighter deep red — deep red figure on red. The gold pattern (shifted 3% of frame width left) emerges at the nose tip, lips and beside the chin. Fingertips slide from chin along the cheek toward the ear; as the head droops, fingers curl in sequence.`,
  },
  {
    numeral: "IV",
    title: "7.50–13.00s — blink, hand, kick, ceiling",
    body: `7.50–8.00s | Hold the composition, hand still on cheek. Full color and hair/clothing detail restored. Red background and gold offset pattern stay. Blink gently.

8.00–9.55s | Ivory tone. The hand leaves the cheek, passing in front of the camera; stretched fingers occupy the right side and bottom of frame. A sharp eye in the gap on the left. Camera moves over the knuckles into a close-up from above, slightly front. Smile relaxes, gaze drops first. Camera scans quickly down the forearm to the ground.

9.55–11.36s | Full-body shot, black silhouette on ivory. Frame flips once (two frames). Color restored. Camera scans 90° horizontally at ankle height, feet and head kept in frame. Shadows appear as horizontal beams on the ceiling. Looking down, center of gravity shifts. At 11.05s, kick a foot at the camera; the sole fills the entire frame at impact.

11.36–13.00s | Camera POV tilts back and bounces. Tilted gray ceiling in frame. At 12.05s the character enters from top-right. A narrow beam of light on the eyes, gaze down. Head tilts slightly, sly smile returns. Left ceiling stays visible to the end.`,
  },
  {
    numeral: "V",
    title: "Audio — 132 BPM swing",
    body: `If there is an independent music track, keep it intact. Otherwise: 132 BPM big-band swing instrumental. Strong brass duet, rising alto saxophone melody. At 3.83s, lively blues alto sax over soft bass and cymbals. At 6.36s, snare drum roll; at 6.73s the full band plays together. At 8.45s the melody returns. At 11.36s brass and bass drum hit together with a deep rumble. Audio runs to the last frame without interruption, volume ducking or speed changes.`,
  },
];

function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.05, rootMargin: "0px 0px 240px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`reveal ${className}`}>
      {children}
    </div>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<"idle" | "done" | "fail">("idle");
  return (
    <button
      type="button"
      aria-label={label}
      className="shrink-0 rounded-full border border-[var(--gold)] px-3 py-1 text-xs font-medium text-[var(--gold)] transition-colors hover:bg-[var(--gold)] hover:text-[#241a05]"
      onClick={async () => {
        const ok = await copyText(text);
        setState(ok ? "done" : "fail");
        window.setTimeout(() => setState("idle"), 2200);
      }}
    >
      {state === "done" ? "Copied" : state === "fail" ? "Copy failed" : "Copy"}
    </button>
  );
}

const MAX_UPLOAD_BYTES = 30 * 1024 * 1024;

function fileKind(file: File): "image" | "video" | null {
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("video/")) return "video";
  if (/\.(jpe?g|png|webp|gif|heic|heif|avif)$/i.test(file.name)) return "image";
  if (/\.(mp4|mov|webm|m4v)$/i.test(file.name)) return "video";
  return null;
}

function UploadStudio() {
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [previewBroken, setPreviewBroken] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [character, setCharacter] = useState("");
  const [whichCharacter, setWhichCharacter] = useState("");
  const [keepOutfit, setKeepOutfit] = useState(true);
  const [notes, setNotes] = useState("");
  const [style, setStyle] = useState<StyleChoice>("spy-noir-13s");
  const [formError, setFormError] = useState("");
  const [formNote, setFormNote] = useState("");

  useEffect(() => {
    if (!file) {
      setPreviewUrl("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setPreviewBroken(false);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const pickFile = (picked: File | null | undefined) => {
    if (!picked) return;
    if (!fileKind(picked)) {
      setFormError("That file isn't an image or video. Upload a Figure 1 photo or a reference video.");
      return;
    }
    if (picked.size > MAX_UPLOAD_BYTES) {
      setFormError(
        `That file is ${formatBytes(picked.size)}. Keep it under 30 MB — a shorter or compressed clip works.`,
      );
      return;
    }
    setFormError("");
    setFormNote("");
    setFile(picked);
    if (!character.trim()) {
      setCharacter(picked.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").slice(0, 120));
    }
  };

  const create = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error("Upload Figure 1 first.");
      const encoded = await fileToBase64(file);
      return api.createWithUpload({
        character: character.trim(),
        whichCharacter: whichCharacter.trim(),
        notes: notes.trim(),
        style,
        keepOutfit,
        startGeneration: true,
        file: {
          dataBase64: encoded.dataBase64,
          mimeType: encoded.mimeType || file.type,
          fileName: file.name,
        },
      });
    },
    onSuccess: (data) => {
      setFile(null);
      setCharacter("");
      setWhichCharacter("");
      setNotes("");
      setStyle("spy-noir-13s");
      setKeepOutfit(true);
      setFormError("");
      setFormNote(
        data.generationStarted
          ? `Generating ${data.request.character} now. The finished 13s cut lands in Your cuts below — this takes a while, you can leave and come back.`
          : `Saved ${data.request.character}, but generation didn't auto-start. ${data.request.generationError || "Tap Generate on its card below."}`,
      );
      window.setTimeout(() => {
        document.getElementById("your-cuts")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 350);
    },
    onError: (error) => setFormError(error.message),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ["creation-requests"] }),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!file) {
      setFormError("Upload Figure 1 first — the photo or video Muse locks onto.");
      return;
    }
    if (!character.trim()) {
      setFormError("Name the character first — that's who Figure 1 locks to.");
      return;
    }
    setFormError("");
    setFormNote("");
    create.mutate();
  };

  const kind = file ? fileKind(file) : null;

  return (
    <section aria-label="Upload and generate" className="mx-auto w-full max-w-5xl px-4 pt-10 sm:px-6">
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-3xl font-black italic leading-tight text-[var(--ivory)] sm:text-4xl">
              Upload Figure 1. <span className="text-[var(--accent)]">Get the MV.</span>
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-[var(--dim)] sm:text-base">
              Drop a photo or reference video here. Muse generates the 13s
              spy-noir cut at the Greninja level and the finished video lands
              in Your cuts below.
            </p>
          </div>
          <span className="font-code text-xs tracking-[0.18em] text-[var(--gold)]">
            13.00s · 16:9 · 132 BPM
          </span>
        </div>
      </Reveal>

      <form
        onSubmit={submit}
        className="mt-6 overflow-hidden rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)]"
      >
        <div
          className={`relative ${dragOver ? "bg-[var(--accent-deep)]/40" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            pickFile(e.dataTransfer.files?.[0]);
          }}
        >
          <input
            id="figure1-upload"
            type="file"
            accept="image/*,video/*"
            aria-label="Upload Figure 1 image or reference video"
            className="sr-only"
            onChange={(e) => {
              pickFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {file && previewUrl && !previewBroken ? (
            <div className="relative aspect-video w-full overflow-hidden bg-black">
              {kind === "video" ? (
                <video
                  src={previewUrl}
                  className="h-full w-full object-contain"
                  controls
                  muted
                  playsInline
                  aria-label={`Preview of uploaded video ${file.name}`}
                  onError={() => setPreviewBroken(true)}
                />
              ) : (
                <img
                  src={previewUrl}
                  alt={`Figure 1 preview: ${file.name}`}
                  className="h-full w-full object-contain"
                  onError={() => setPreviewBroken(true)}
                />
              )}
              <span className="font-code absolute left-3 top-3 rounded bg-black/65 px-2 py-1 text-[11px] tracking-[0.16em] text-[var(--gold)]">
                FIGURE 1 LOCKED
              </span>
            </div>
          ) : (
            <label
              htmlFor="figure1-upload"
              className={`halftone-ivory flex aspect-video w-full cursor-pointer flex-col items-center justify-center gap-3 px-6 text-center sm:aspect-[21/9] ${
                dragOver ? "outline outline-2 outline-[var(--gold)]" : ""
              }`}
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)]">
                <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 16V4" />
                  <path d="m6 10 6-6 6 6" />
                  <path d="M4 20h16" />
                </svg>
              </span>
              <span className="font-display text-2xl font-bold italic text-[var(--ivory)]">
                {file ? file.name : "Drop Figure 1 here"}
              </span>
              <span className="max-w-md text-sm leading-6 text-[var(--dim)]">
                {file
                  ? "Preview isn't available for this format here, but the file is ready to upload."
                  : "Tap to pick a photo or video, or drag one in. One character, clear face, outfit visible. Up to 30 MB."}
              </span>
            </label>
          )}
        </div>

        {file && (
          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] px-4 py-3 sm:px-5">
            <span className="min-w-0 flex-1 truncate text-sm text-[var(--dim)]">
              {file.name} · {formatBytes(file.size)} · {kind === "video" ? "reference video" : "Figure 1 image"}
            </span>
            <label
              htmlFor="figure1-upload"
              className="cursor-pointer rounded-full border border-[var(--gold)] px-3.5 py-1.5 text-sm font-medium text-[var(--gold)]"
            >
              Replace
            </label>
            <button
              type="button"
              aria-label="Remove uploaded file"
              onClick={() => setFile(null)}
              className="rounded-full px-3 py-1.5 text-sm text-[var(--dim)] underline-offset-4 hover:text-[#ff9d8a] hover:underline"
            >
              Remove
            </button>
          </div>
        )}

        <div className="grid gap-5 border-t border-[var(--border)] p-5 sm:grid-cols-2 sm:p-6">
          <div>
            <label htmlFor="character" className={LABEL_CLASS}>
              Character name
            </label>
            <input
              {...FIELDS.createWithUpload.character}
              id="character"
              className={`${INPUT_CLASS} mt-1.5`}
              value={character}
              onChange={(e) => setCharacter(e.target.value)}
              placeholder="e.g. Greninja"
              autoComplete="off"
            />
            <p className={HINT_CLASS}>Who the cut locks onto.</p>
          </div>
          <div>
            <label htmlFor="which-character" className={LABEL_CLASS}>
              Which character, if several in frame
            </label>
            <input
              {...FIELDS.createWithUpload.whichCharacter}
              id="which-character"
              className={`${INPUT_CLASS} mt-1.5`}
              value={whichCharacter}
              onChange={(e) => setWhichCharacter(e.target.value)}
              placeholder="e.g. right character only, no Ash"
              autoComplete="off"
            />
            <p className={HINT_CLASS}>Single character only — name the pick.</p>
          </div>
          <div>
            <span className={LABEL_CLASS}>Keep the outfit?</span>
            <div className="mt-1.5 flex overflow-hidden rounded-full border border-[var(--border)]" role="group" aria-label="Keep outfit choice">
              {[
                { value: true, label: "Yes, exact outfit" },
                { value: false, label: "No, change it" },
              ].map((option) => (
                <button
                  key={option.label}
                  type="button"
                  aria-label={option.label}
                  aria-pressed={keepOutfit === option.value}
                  onClick={() => setKeepOutfit(option.value)}
                  className={`flex-1 px-3 py-2.5 text-sm font-medium transition-colors ${
                    keepOutfit === option.value
                      ? "bg-[var(--gold)] text-[#241a05]"
                      : "bg-[#171008] text-[var(--dim)]"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <p className={HINT_CLASS}>Say what to change it to in notes.</p>
          </div>
          <div>
            <label htmlFor="style" className={LABEL_CLASS}>
              Style
            </label>
            <select
              id="style"
              aria-label="Style choice"
              className={`${INPUT_CLASS} mt-1.5`}
              value={style}
              onChange={(e) => setStyle(e.target.value as StyleChoice)}
            >
              {(Object.keys(STYLE_LABELS) as StyleChoice[]).map((key) => (
                <option key={key} value={key}>
                  {STYLE_LABELS[key]}
                </option>
              ))}
            </select>
            <p className={HINT_CLASS}>Default is the exact approved recipe.</p>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="notes" className={LABEL_CLASS}>
              Notes
            </label>
            <textarea
              {...FIELDS.createWithUpload.notes}
              id="notes"
              className={`${INPUT_CLASS} mt-1.5 min-h-20 resize-y`}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Keep the tongue-scarf. Swap vermilion for teal. Anything Muse must not miss."
            />
          </div>
        </div>

        <div className="border-t border-[var(--border)] px-5 py-5 sm:px-6">
          {formError && (
            <p role="alert" className="mb-4 text-sm font-medium text-[#ff9d8a]">
              {formError}
            </p>
          )}
          {formNote && (
            <p role="status" className="mb-4 text-sm font-medium leading-6 text-[var(--gold)]">
              {formNote}
            </p>
          )}
          <button
            type="submit"
            disabled={create.isPending}
            className="w-full rounded-full bg-[var(--accent)] px-6 py-3.5 text-base font-semibold text-[var(--on-accent)] transition-transform active:scale-[0.98] disabled:opacity-60 sm:w-auto sm:min-w-64"
          >
            {create.isPending ? "Uploading…" : "Generate my 13s MV"}
          </button>
          <p className="mt-3 text-xs leading-5 text-[var(--dim)]">
            Generation runs in the background at the approved level — reference
            sheet, identity lock, full beat timeline, swing audio, QC. $0,
            nothing publishes.
          </p>
        </div>
      </form>
    </section>
  );
}

function StatusChip({ status }: { status: Status }) {
  const styles: Record<Status, string> = {
    queued: "border-[var(--border)] text-[var(--dim)]",
    generating: "border-[var(--gold)] text-[var(--gold)]",
    sent: "border-[var(--border)] text-[var(--dim)]",
    done: "bg-[var(--gold)] text-[#241a05] border-[var(--gold)]",
    failed: "border-[#ff9d8a] text-[#ff9d8a]",
  };
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status === "generating" && <span className="status-pulse h-1.5 w-1.5 rounded-full bg-[var(--gold)]" aria-hidden="true" />}
      {STATUS_LABELS[status]}
    </span>
  );
}

function Gallery() {
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const requests = useQuery({
    queryKey: ["creation-requests"],
    queryFn: () => api.listRequests({}),
    refetchInterval: (query) =>
      query.state.data?.requests.some((r) => r.status === "generating")
        ? 10000
        : false,
  });
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["creation-requests"] });

  const start = useMutation({
    mutationFn: (id: number) => api.startGeneration({ id }),
    onSuccess: (data) => {
      setActionError(
        data.generationStarted
          ? ""
          : data.request.generationError || "Generation didn't start. Try again.",
      );
    },
    onError: (error) => setActionError(error.message),
    onSettled: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: number) => api.deleteRequest({ id }),
    onError: (error) => setActionError(error.message),
    onSettled: invalidate,
  });

  return (
    <section id="your-cuts" aria-label="Your cuts" className="mx-auto w-full max-w-5xl scroll-mt-6 px-4 pt-12 sm:px-6">
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-display text-2xl font-bold italic text-[var(--ivory)] sm:text-3xl">
            Your cuts
          </h2>
          <span className="font-code text-xs tracking-[0.18em] text-[var(--gold)]">
            FINISHED VIDEOS LAND HERE
          </span>
        </div>
      </Reveal>

      {actionError && (
        <p role="alert" className="mt-4 text-sm font-medium text-[#ff9d8a]">
          {actionError}
        </p>
      )}

      {requests.isPending ? (
        <p className="mt-5 text-sm text-[var(--dim)]">Loading your cuts…</p>
      ) : requests.isError ? (
        <div className="mt-5">
          <p className="text-sm text-[#ff9d8a]">
            Couldn't load your cuts: {requests.error.message}
          </p>
          <button
            type="button"
            onClick={() => void requests.refetch()}
            className="mt-3 rounded-full border border-[var(--gold)] px-4 py-2 text-sm font-medium text-[var(--gold)]"
          >
            Try again
          </button>
        </div>
      ) : requests.data.requests.length === 0 ? (
        <p className="mt-5 max-w-xl text-sm leading-6 text-[var(--dim)]">
          Nothing here yet. Upload Figure 1 above and your first cut will
          appear here when it's done.
        </p>
      ) : (
        <ul className="mt-6 grid gap-5 md:grid-cols-2">
          {requests.data.requests.map((r) => (
            <li
              key={r.id}
              className="overflow-hidden rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)]"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-black">
                {r.result?.url ? (
                  <video
                    src={r.result.url}
                    poster={r.upload?.kind === "image" ? (r.upload.url ?? undefined) : undefined}
                    className="h-full w-full object-contain"
                    controls
                    playsInline
                    preload="metadata"
                    aria-label={`Finished spy-noir MV for ${r.character}`}
                  />
                ) : r.upload?.url && r.upload.kind === "image" ? (
                  <>
                    <img
                      src={r.upload.url}
                      alt={`Figure 1 upload for ${r.character}`}
                      className="h-full w-full object-cover opacity-80"
                      loading="lazy"
                    />
                    <span className="font-code absolute bottom-3 left-3 rounded bg-black/65 px-2 py-1 text-[11px] tracking-[0.16em] text-[var(--ivory)]">
                      {r.status === "generating"
                        ? "GENERATING FROM THIS FIGURE 1…"
                        : "FIGURE 1 — PREVIEW, NOT THE FINISHED MV"}
                    </span>
                  </>
                ) : r.upload?.url && r.upload.kind === "video" ? (
                  <video
                    src={r.upload.url}
                    className="h-full w-full object-contain"
                    controls
                    muted
                    playsInline
                    preload="metadata"
                    aria-label={`Reference video upload for ${r.character}`}
                  />
                ) : (
                  <div className="halftone-ivory flex h-full w-full flex-col items-center justify-center gap-2 px-6 text-center">
                    <span className="font-display text-xl font-bold italic text-[var(--ivory)]">
                      {r.status === "done" ? "Delivered in chat" : "No upload saved"}
                    </span>
                    <span className="text-sm leading-6 text-[var(--dim)]">
                      {r.status === "done"
                        ? "This cut was made before uploads lived here. New ones play right in this card."
                        : "Upload Figure 1 above to generate this one here."}
                    </span>
                  </div>
                )}
              </div>

              <div className="p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-display truncate text-xl font-bold italic leading-snug text-[var(--ivory)]">
                      {r.character}
                    </p>
                    <p className="mt-1 text-sm leading-6 text-[var(--dim)]">
                      {STYLE_LABELS[r.style]}
                      {r.whichCharacter ? ` · ${r.whichCharacter}` : ""}
                      {" · "}
                      {new Date(r.created_at).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}
                    </p>
                  </div>
                  <StatusChip status={r.status} />
                </div>

                {r.notes && (
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#e8dcc0]">
                    {r.notes}
                  </p>
                )}
                {r.status === "generating" && (
                  <p className="mt-2 text-sm leading-6 text-[var(--gold)]">
                    Muse is generating it now. This card updates on its own
                    when the video lands.
                  </p>
                )}
                {r.generationError && r.status !== "generating" && (
                  <p className="mt-2 text-sm leading-6 text-[#ff9d8a]">
                    {r.generationError}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {r.result?.url && (
                    <a
                      href={r.result.url}
                      download={r.result.fileName || "spy-noir-mv.mp4"}
                      aria-label={`Download finished MV for ${r.character}`}
                      className="rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--on-accent)]"
                    >
                      Download MP4
                    </a>
                  )}
                  {r.upload && r.status !== "generating" && r.status !== "done" && (
                    <button
                      type="button"
                      aria-label={`Generate MV for ${r.character}`}
                      disabled={start.isPending}
                      onClick={() => start.mutate(r.id)}
                      className="rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--on-accent)] disabled:opacity-60"
                    >
                      {start.isPending
                        ? "Starting…"
                        : r.status === "failed"
                          ? "Generate again"
                          : "Generate"}
                    </button>
                  )}
                  {r.upload && r.status === "done" && !r.result && (
                    <button
                      type="button"
                      aria-label={`Generate MV for ${r.character} in the space`}
                      disabled={start.isPending}
                      onClick={() => start.mutate(r.id)}
                      className="rounded-full border border-[var(--gold)] px-4 py-2 text-sm font-medium text-[var(--gold)] disabled:opacity-60"
                    >
                      Generate in space
                    </button>
                  )}
                  <CopyButton text={briefFor(r)} label={`Copy chat brief for ${r.character}`} />
                  <span className="flex-1" />
                  {confirmDeleteId === r.id ? (
                    <>
                      <button
                        type="button"
                        aria-label={`Confirm delete ${r.character}`}
                        disabled={remove.isPending}
                        onClick={() => {
                          remove.mutate(r.id);
                          setConfirmDeleteId(null);
                        }}
                        className="rounded-full bg-[var(--accent)] px-3.5 py-1.5 text-sm font-semibold text-[var(--on-accent)]"
                      >
                        Delete it
                      </button>
                      <button
                        type="button"
                        aria-label="Keep this creation"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-full border border-[var(--border)] px-3.5 py-1.5 text-sm text-[var(--dim)]"
                      >
                        Keep
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      aria-label={`Delete ${r.character}`}
                      onClick={() => setConfirmDeleteId(r.id)}
                      className="rounded-full px-3 py-1.5 text-sm text-[var(--dim)] underline-offset-4 hover:text-[#ff9d8a] hover:underline"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}


export function App() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [time, setTime] = useState(0);

  const activeBeat = BEATS.findIndex((b) => time >= b.start && time < b.end);

  const allRecipe = SECTIONS.map(
    (s) => `Section ${s.numeral} — ${s.title}\n\n${s.body}`,
  ).join("\n\n---\n\n");

  const seekTo = (seconds: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = seconds;
    void video.play().catch(() => {});
    setPlaying(true);
    heroRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play().catch(() => {});
      setPlaying(true);
    } else {
      video.pause();
      setPlaying(false);
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
    if (!video.muted && video.paused) {
      void video.play().catch(() => {});
      setPlaying(true);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />

      {/* ---------- Hero: the real sample ---------- */}
      <section ref={heroRef} aria-label="Greninja spy-noir sample" className="pt-safe">
        <div
          className="grain relative mx-auto aspect-video w-full overflow-hidden bg-black"
          style={{ maxWidth: "min(100%, calc(86vh * 16 / 9))" }}
        >
          <video
            ref={videoRef}
            className="absolute inset-0 h-full w-full object-cover"
            src={sampleVideo}
            poster={poster}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            aria-label="Greninja spy-noir MV sample, 13 seconds"
            onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-black/90 via-black/50 to-transparent" />
          <div className="halftone pointer-events-none absolute inset-x-0 bottom-0 h-24 opacity-40 [mask-image:linear-gradient(to_top,black,transparent)]" />

          <div className="font-code absolute left-4 top-4 text-[11px] tracking-[0.18em] text-[var(--ivory)]/90 sm:left-6 sm:top-5 sm:text-xs">
            13.00s · 16:9 · 132 BPM
          </div>
          <div className="font-code absolute right-4 top-4 text-[11px] tracking-[0.18em] text-[var(--gold)] sm:right-6 sm:top-5 sm:text-xs">
            GRENINJA ONLY
          </div>

          <div className="absolute bottom-0 left-0 right-0 flex items-end justify-between gap-3 p-4 sm:p-6">
            <div className="min-w-0">
              <h1 className="font-display title-offset text-[13vw] font-black italic leading-[0.9] tracking-tight text-[var(--ivory)] sm:text-7xl lg:text-8xl">
                Spy-Noir
              </h1>
              <p className="mt-2 max-w-md text-sm leading-6 text-[var(--ivory)]/90 sm:text-base">
                The approved cut. This finish, every time — upload Figure 1
                below and get yours back in this space.
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-2">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={playing ? "Pause sample" : "Play sample"}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)] shadow-lg transition-transform active:scale-95"
              >
                {playing ? (
                  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="1" width="4" height="14" fill="currentColor" /><rect x="10" y="1" width="4" height="14" fill="currentColor" /></svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 1 L14 8 L3 15 Z" fill="currentColor" /></svg>
                )}
              </button>
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? "Turn sound on" : "Mute sample"}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--ivory)]/50 bg-black/45 text-[var(--ivory)] backdrop-blur-sm transition-transform active:scale-95"
              >
                {muted ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5 6 9H2v6h4l5 4z" fill="currentColor" stroke="none" /><line x1="16" y1="9" x2="22" y2="15" /><line x1="22" y1="9" x2="16" y2="15" /></svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5 6 9H2v6h4l5 4z" fill="currentColor" stroke="none" /><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M18.5 5.5a9.4 9.4 0 0 1 0 13" /></svg>
                )}
              </button>
            </div>
          </div>

          <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/15">
            <div
              className="h-full bg-[var(--gold)]"
              style={{ width: `${Math.min(100, (time / 13) * 100)}%` }}
            />
          </div>
        </div>

        {/* Marquee ticker */}
        <div className="marquee overflow-hidden bg-[var(--accent)] py-2" aria-hidden="true">
          <div className="marquee-track font-code text-xs tracking-[0.22em] text-[var(--on-accent)]">
            {[0, 1].map((half) => (
              <span key={half} className="whitespace-nowrap pr-2">
                2-FRAME HOLD · VERMILION / IVORY / GOLD · OFFSET SILHOUETTE ·
                HALFTONE EYE · 3.86 RED FLIP · 11.05 SOLE FILLS FRAME · 132 BPM
                SWING · SINGLE CHARACTER · FIGURE 1 LOCKED ·&nbsp;
              </span>
            ))}
          </div>
        </div>
      </section>

      <UploadStudio />
      <Gallery />

      <main className="mx-auto w-full max-w-5xl px-4 pb-16 sm:px-6">
        {/* ---------- Beats ---------- */}
        <Reveal className="pt-10">
          <h2 className="font-display text-2xl font-bold italic text-[var(--ivory)] sm:text-3xl">
            The 13 seconds, beat by beat
          </h2>
          <p className="mt-2 text-sm leading-6 text-[var(--dim)]">
            Real frames from the cut. Tap a beat and it plays from there.
          </p>
        </Reveal>

        <div className="mt-6 border-t border-[var(--border)]">
          {BEATS.map((beat, i) => (
            <button
              key={beat.range}
              type="button"
              onClick={() => seekTo(beat.start)}
              aria-label={`Play from ${beat.range} seconds: ${beat.title}`}
              className={`beat-row flex w-full items-center gap-4 border-b border-[var(--border)] px-2 py-3 text-left sm:gap-6 sm:px-3 sm:py-4 ${i === activeBeat ? "is-active" : ""}`}
            >
              <img
                src={beat.frame}
                alt={`Frame at ${beat.range} seconds: ${beat.title}`}
                className="aspect-video w-28 shrink-0 rounded-[4px] border border-[var(--border)] object-cover sm:w-44"
                loading="lazy"
              />
              <span className="beat-shift min-w-0">
                <span className="font-code block text-xs tracking-[0.14em] text-[var(--gold)]">
                  {beat.range}s
                </span>
                <span className="font-display mt-0.5 block text-lg font-bold italic leading-snug text-[var(--ivory)] sm:text-xl">
                  {beat.title}
                </span>
                <span className="mt-1 hidden text-sm leading-6 text-[var(--dim)] sm:block">
                  {beat.desc}
                </span>
              </span>
              <span aria-hidden="true" className="ml-auto shrink-0 text-[var(--gold)]">
                <svg width="14" height="14" viewBox="0 0 16 16"><path d="M3 1 L14 8 L3 15 Z" fill="currentColor" /></svg>
              </span>
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs leading-5 text-[var(--dim)] sm:hidden">
          Full beat descriptions are in the recipe below, sections II–IV.
        </p>

        {/* ---------- Audio ---------- */}
        <Reveal className="pt-12">
          <div className="halftone-ivory relative overflow-hidden rounded-[var(--radius)] bg-[var(--ivory)] p-5 text-[#241a10] sm:p-7">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-2xl font-bold italic sm:text-3xl">
                Audio — 132 BPM swing
              </h2>
              <span className="font-code text-xs tracking-[0.18em] text-[var(--accent-deep)]">
                BIG BAND · NO DUCKING
              </span>
            </div>
            <ul className="mt-4 divide-y divide-[#241a10]/15">
              {AUDIO_HITS.map(([at, what]) => (
                <li key={at} className="flex gap-4 py-2.5">
                  <button
                    type="button"
                    onClick={() => seekTo(Number(at))}
                    aria-label={`Play from ${at} seconds`}
                    className="font-code shrink-0 rounded px-1 text-sm font-bold text-[var(--accent-deep)] underline decoration-[var(--gold)] decoration-2 underline-offset-4"
                  >
                    {at}s
                  </button>
                  <span className="text-sm leading-6 sm:text-base">{what}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm leading-6 text-[#5c4a2e]">
              Got your own track? It stays intact and the hits move to it.
            </p>
          </div>
        </Reveal>

        {/* ---------- Recipe ---------- */}
        <Reveal className="pt-12">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold italic text-[var(--ivory)] sm:text-3xl">
                The recipe, five sections
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-[var(--dim)]">
                Send all five to the AI together, with the reference photo as
                Figure 1. That's the whole trick.
              </p>
            </div>
            <CopyButton text={allRecipe} label="Copy all five recipe sections" />
          </div>
        </Reveal>

        <div className="mt-6 space-y-3">
          {SECTIONS.map((section, i) => (
            <details
              key={section.numeral}
              className="recipe overflow-hidden rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)]"
              open={i === 0}
            >
              <summary
                className="flex items-center gap-4 px-4 py-4 sm:px-5"
                aria-label={`Section ${section.numeral}: ${section.title}`}
              >
                <span className="font-display w-10 shrink-0 text-3xl font-black italic text-[var(--accent)]">
                  {section.numeral}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-semibold text-[var(--ivory)] sm:text-lg">
                    {section.title}
                  </span>
                </span>
                <span className="recipe-chev shrink-0 text-[var(--gold)]" aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 16 16"><path d="M5 2 L11 8 L5 14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
                </span>
              </summary>
              <div className="border-t border-[var(--border)] px-4 py-4 sm:px-5">
                <div className="mb-3 flex justify-end">
                  <CopyButton
                    text={`Section ${section.numeral} — ${section.title}\n\n${section.body}`}
                    label={`Copy section ${section.numeral}`}
                  />
                </div>
                <p className="whitespace-pre-wrap text-[15px] leading-7 text-[#e8dcc0]">
                  {section.body}
                </p>
              </div>
            </details>
          ))}
        </div>

        {/* ---------- Figure 1 + honest notes ---------- */}
        <div className="grid gap-6 pt-12 sm:grid-cols-2">
          <Reveal>
            <figure className="overflow-hidden rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)]">
              <img
                src={figure1}
                alt="Figure 1 reference: Ash on the left, Greninja on the right"
                className="aspect-[500/312] w-full object-cover"
                loading="lazy"
              />
              <figcaption className="px-4 py-3 text-sm leading-6 text-[var(--dim)]">
                <span className="font-code text-xs tracking-[0.16em] text-[var(--gold)]">
                  FIGURE 1
                </span>
                <br />
                Greninja only — right character, no Ash. Human beats were
                adapted to him: tongue-scarf for lips/teeth, webbed fingers on
                cheek, webbed foot for the 11.05 kick.
              </figcaption>
            </figure>
          </Reveal>

          <Reveal>
            <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-5">
              <h2 className="font-display text-xl font-bold italic text-[var(--ivory)]">
                Straight notes
              </h2>
              <ul className="mt-3 space-y-2.5 text-sm leading-6 text-[#e8dcc0]">
                <li>Sub-second hits (3.86 flip, 11.05 sole-fill) land close, not frame-exact.</li>
                <li>There's a brief near-black dip around 6s in this sample.</li>
                <li>Single character only. Two in the photo? Pick one, like Greninja.</li>
                <li>No Figure 1, no lock. The reference photo is required.</li>
                <li>$0. Nothing publishes anywhere.</li>
              </ul>
            </div>
          </Reveal>
        </div>

        <footer className="mt-14 border-t border-[var(--border)] pt-5 text-sm leading-6 text-[var(--dim)]">
          How it works: upload Figure 1 above → Muse generates at this finish →
          the video lands in Your cuts, ready to play and download.
        </footer>
      </main>
    </div>
  );
}
