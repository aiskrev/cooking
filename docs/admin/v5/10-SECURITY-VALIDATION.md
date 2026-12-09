# 10 — Security validation

- **RBAC.** Every new route is mapped in `cms/lib/rbac.mjs` (default deny):
  - `/admin/api/recipes/:slug/photos/*` → `media.write`;
  - `/admin/api/media/recipes` and `/admin/media/trash-thumb/*` → `media.read`;
  - `/admin/api/media/trash/restore(-bulk)` → `media.write`;
  - permanent delete → `recipes.delete`.
- **Tests:**
  - `photoops.test.mjs`: a viewer gets 403 for trash, transfer, roles and restore-bulk; search stays
    read-only.
  - Browser test step 15: an anonymous POST to `photos/trash` gets 401.
- **CSRF / origin.** All writes go through `api()` with the CSRF header. The existing app middleware is
  unchanged.
- **Input validation:**
  - slugs use `SLUG_RE` and file names `FILE_RE`;
  - trash names use `^\d{10,}-[A-Za-z0-9._-]+$` and are rejected if they contain `..`;
  - bodies are limited to 64 KB; restore-bulk is capped at 200 items; the search query to 80 characters.
- **Path safety.** Trash thumbnails are resolved with `path.join(trash, slug, name)` only after both
  parts pass the regexes. Sharp runs with `limitInputPixels`.
- **No new inline script.** CSP stays `'self'`. The new code is in `gallery.js`, `trash.js` and
  `admin.js`. HTML output is escaped with `esc()`; the palette escapes all server text.
- **Locks.** All photo mutations are refused (409) while a site publish runs.
- **Audit.** Each mutation writes to `audit_events` with the user and IP.
- **Secrets.** The test harness generates a random test password in memory, passes it through the
  environment and never prints it. No credentials are committed.
