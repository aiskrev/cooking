# 05 — Moving and copying photos between recipes

`transferPhotos(ctx, { from, to, files, mode: 'move'|'copy', position, expectedMtime, userId })`
(`cms/lib/photoops.mjs`).

1. **Validation.**
   - Both recipes must exist and be different.
   - The file names must match `FILE_RE`, be unique and exist.
   - The source `mtime` is checked; a mismatch returns 409.
2. **For each file:**
   - copy the published bytes;
   - on a name collision in the target, rename to `-2`, `-3`, … (`freeName`);
   - copy the original into `originals/<to>/` and insert a `media_assets` row (crop/rotation kept);
   - copy the BG and EN meta (alt, caption, provenance) without the order;
   - add a manifest entry if the source had one.
3. **Insertion** at `position` (1-based) or at the end. A target without a cover gets the first
   transferred photo as its cover.
4. **Move only:** remove the files from the source (file, media row, manifest entry, meta, roles and
   step links), fall back the cover explicitly, and commit.
5. **Failure** while writing the target is compensated: the copied files and rows are removed, so the
   source is never left half-moved.

**UI.** The picker dialog offers:
- move / copy radios;
- search with cover thumbnails, category, photo count and status;
- placement: start, end or position;
- a plain-language summary of what will happen.

After the transfer, a toast offers "Отвори рецептата".

**Evidence:**
- `cms/test/photoops.test.mjs`: move with a name collision (SHA-256 of the bytes, BG/EN meta and
  manifest checked), moving the cover and a step-linked photo, copy.
- Browser test steps 11–12: move with a renamed collision, then copy.
