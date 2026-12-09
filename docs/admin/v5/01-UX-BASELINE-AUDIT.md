# 01 — UX baseline audit (before v5)

Baseline: `main` at `e0fe9d7` (2026-12-08). This audit comes from reading the editor code
(`cms/public/editor.js`, `cms/routes/*.mjs`) and the existing e2e scripts. It was **not** done with a
recorded user session: no baseline screenshots were taken before the change. The click counts below
are derived from the UI code paths.

## Photo management on the recipe editor (baseline)

| Task | Baseline interaction | Steps / clicks |
|---|---|---|
| Move photo 10 → position 1 | 9 clicks on "◀ Премести назад", **or** drag the small `⋮⋮` handle in a long form grid. Then **"Запази"** for the whole recipe. | 10 (buttons) or 1 drag + 1 save |
| Persist order | Only via the global "Запази"; leaving the page lost unsaved order (no autosave of the gallery). | +1 |
| Delete a photo | "Изтрий" → modal confirm every time → no undo. To recover: open Media → Trash → "Върни", which restored with a **placeholder alt**, at the **end** of the gallery, without its step/cover roles. | 2 to delete; ≥4 to recover, roles lost |
| Delete several photos | One at a time (no selection). | 2 per photo |
| Make cover | Radio button inside the photo's form card, then "Запази". | 2 |
| Move/copy a photo to another recipe | **Not possible.** Download the file, upload it into the other recipe, retype alt/caption, delete it from the source. | ≥8, and the provenance (original, crop, manifest) was lost |
| See a photo large | Not available in the editor. | — |
| Find a recipe from anywhere | Recipes list page → search field. | 2–3 |
| Trash | Text table: slug, file name, date, size. No thumbnail, no recipe title, no alt, no "who", no bulk restore. | — |

## Defects found during the audit

1. **The publish blocker.** Deleting a photo moved the file to the trash but left its entry in
   `manifest.json` and its `photos` meta in `index.en.md`. `validate-recipes` then failed with
   "манифестът сочи липсващ файл", which blocked site publishing. The root cause is fixed in PR #67
   (included in this branch).
2. Restoring from the trash lost the alt, the position, the step link and the media row (no record of
   them was kept).
3. The sidebar was a flat list of 20 links.
