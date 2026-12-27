<div align="center">

# Spy-Noir MV Studio

### One character image in. A 13-second hand-drawn spy-noir music video out.

Vermilion / ivory / gold. 2-frame hold. 132 BPM swing. Beat-synced hits, identity locked, tone matched to your source, cute stays cute, fierce stays fierce.

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![13 seconds](https://img.shields.io/badge/13.00s_·_1280×720-111111?style=for-the-badge)
![132 BPM](https://img.shields.io/badge/132_BPM-8B1E1E?style=for-the-badge)

**The bar, in the builder's own verdict on the first approved cut: "I love this level. This is very good."**
Every future cut is judged against that finish, never a simplified toy version.

</div>


![Spy-noir poster frame](samples/spy-noir-poster-frame.webp)

Sample frame made for this repo. Original silhouette, no copyrighted character.

---

## The bar
First approved cut: 13.00s, 1280×720. Verdict: "I love this level. This is very good." Every future cut is judged against that finish, realistic, professional, very smooth, never a simplified toy version.
## Features
- Identity lock: character stays themselves, tone matches source (cute stays cute, fierce stays fierce; mascot teeth small, not fang-forward)
- Locked timeline + audio cues + contact-sheet QC in `docs/master-prompt.md` (399-line reproducible prompt)
- Upload Figure 1 → Generate → finished cut in gallery (app in `src/`)
- Beat strip / frame inspection UI
## How to use it
1. Pick a clear Figure 1 (one character, readable silhouette).
2. Run `docs/master-prompt.md` with your image/video model, swapping only the character description.
3. QC: duration, beat hits, identity, tone, no near-black dips, contact sheet review.
## Rights note
Copyrighted-character sample video/frames are excluded from this public package; placeholder media only. Use characters you own or have rights to.
## Repo layout
`src/` app source · `docs/master-prompt.md` full master prompt · `samples/` notes
## Status
Built Dec 2026. License: see `LICENSE-NOTE.md`.
## Privacy
No credentials, emails, personal photos, account data, or databases are included. Sample media is AI-generated or placeholder. Verify rights before using third-party characters, brands, music, or photos.

## Code
Full app source included: `src/client/src/` (App.tsx, main.tsx, api.ts), `src/server/src/` (actions.ts, schema.ts), `client/index.html`, `package.json`, tsconfig. Master prompt in `docs/master-prompt.md` works standalone with an image/video model.

## What each file is

| Path | What it is |
|---|---|
| `docs/master-prompt.md` | The full reproducible prompt: locked 13s timeline, beat cues, QC. Works standalone with an image/video model. |
| `src/client/src/App.tsx` | Main app UI: upload, generate, gallery, beat-strip inspection. Code provided. |
| `src/client/src/api.ts` / `main.tsx` / `theme.css` | API client, app entry, styling. |
| `src/server/src/actions.ts` / `schema.ts` | Server actions and database schema. |
| `src/drizzle/` | Database migration SQL + journal. Database itself excluded. |
| `client/index.html` | Client entry page. |
| `package.json` / `bunfig.toml` / `tsconfig.base.json` | Package and TypeScript/Bun config. |
| `samples/` | Sample notes/media. Copyrighted-character cut excluded. |
| `LICENSE-NOTE.md` / `.gitignore` | License note; keeps env/db/build files out of git. |

Code status: full source provided as reference. The prompt path is runnable today with an image/video model; the app source needs its original runtime/deps to run end to end.
