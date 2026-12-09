# 04 — Visual photo management

## Server API (`cms/routes/photos.mjs`, logic in `cms/lib/photoops.mjs`)

| Method & path | Permission | Purpose |
|---|---|---|
| `PUT /admin/api/recipes/:slug/photos/layout` (existing) | media.write | Save the order (`expectedMtime` → 409 on conflict) |
| `POST /admin/api/recipes/:slug/photos/impact` | media.write | What a delete would affect: roles, steps, story |
| `POST /admin/api/recipes/:slug/photos/trash` | media.write | Move a group to the trash in one commit; explicit cover fallback |
| `POST /admin/api/recipes/:slug/photos/untrash` | media.write | Undo a trash: exact positions, roles reclaimed |
| `POST /admin/api/recipes/:slug/photos/roles` | media.write | cover / hero / social, independent of the order |
| `POST /admin/api/recipes/:slug/photos/transfer` | media.write | Move or copy to another recipe (see 05) |
| `GET /admin/api/media/recipes?q=&exclude=` | media.read | Recipe picker search (BG/EN title, slug, category, cuisine) |
| `GET /admin/media/card/:slug/:file` | media.read | 640 px card rendition |

Every successful change:
- writes the BG recipe (order 1..n);
- records a revision;
- updates the EN translation meta through `afterSourceSaved`;
- is written to `audit_events` (`media.trash`, `media.untrash`, `media.roles`, `media.move`,
  `media.copy`, `media.restore`).

Changes are refused with 409 while a site publish is running.

## Client (`cms/public/gallery.js`)

`mountGallery(...)` owns the order, the selection, the history, autosave and all dialogs.

- **Server is the source of truth.** Server replies are merged through `adopt()`. Only the
  photo-related fields are taken (photos, cover/hero/social, carousel, step photo links), so unsaved
  recipe text in the editor is never overwritten.
- **History entries** are `order`, `roles` and `trash`. Undoing `trash` calls `untrash` with the trash
  names the server returned; redoing it trashes the same files again.
- **Viewer** shows "Снимка i от n" and supports arrows, zoom (+/−/0, double-click), make cover,
  delete and "Още".
- **Replace** shows a "сега / нова" comparison and explains what is kept. The old file goes to the
  trash as "Стара версия (заменена)".
