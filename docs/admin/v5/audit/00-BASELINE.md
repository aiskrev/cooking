# 00 — Baseline (audit start, 2026-12-08T15:17:31Z)

```
repo: https://github.com/aiskrev/cooking.git
branch: audit/admin-cms-v5-verification-remediation
head: 08becd8c6c3858656a86b83a0bd935593ca8f351
origin/main: e0fe9d711e96b8566e4e4fbe1c5f459f01453490
status: 1 changed paths

## commits on v5 vs main
08becd8 v5: документация (docs/admin/v5/00–16) и доказателства от браузърния тест (57/57 ×3)
23d83ff v5 обвивка: меню по групи, „Кошче за снимки“ в менюто, бързо търсене Ctrl+K (рецепти и страници)
867064b v5 кошче за снимки: миниатюри, рецепта, описание, кой и кога е изтрил, търсене, групово връщане по старите места
3d94d71 v5 галерия (интерфейс): влачене на самата снимка, автоматичен запис, отмяна, кошче с „Отмени“, местене между рецепти
d3345de v5 галерия (сървър): изтриване на група с отмяна, роли, местене и копиране между рецепти
dee9d44 Изтриване на снимка: регистърът на произхода и английската версия не остават да сочат липсващ файл

## open PRs
#68 feature/admin-cms-v5-premium-ux — Администрация v5: визуално управление на снимките, кошче, Ctrl+K
#67 fix/photo-delete-manifest — Поправка: изтрита снимка блокираше публикуването („манифестът сочи липсващ файл“)

## migrations
001_init.sql
002_accounts.sql
003_rbac.sql
004_ops.sql
005_rotation.sql
006_workflow.sql

## deps
  "dependencies": {
    "@astrojs/rss": "4.0.19",
    "@astrojs/sitemap": "3.7.5",
    "@hono/node-server": "2.1.9",
    "@node-rs/argon2": "2.2.2",
    "astro": "7.4.12",
    "hono": "4.13.19",
    "nodemailer": "10.4.0",
    "qrcode-generator": "2.0.4",
    "sharp": "0.35.5",
    "yaml": "2.9.1"
  "devDependencies": {
    "pagefind": "1.6.0"

## v5 diff stat vs main
 cms/app.mjs                             |   2 +
 cms/lib/library.mjs                     |  45 +-
 cms/lib/media.mjs                       |  26 +-
 cms/lib/photoops.mjs                    | 245 +++++++++++
 cms/lib/photostore.mjs                  |  67 +++
 cms/lib/rbac.mjs                        |   2 +-
 cms/public/admin.css                    | 103 +++++
 cms/public/admin.js                     |  67 ++-
 cms/public/editor.js                    |  29 +-
 cms/public/gallery.js                   | 739 ++++++++++++++++++++++----------
 cms/public/trash.js                     |  56 +++
 cms/routes/api.mjs                      |  12 +-
 cms/routes/ops.mjs                      |  35 +-
 cms/routes/pages.mjs                    |   1 +
 cms/routes/photos.mjs                   | 101 +++++
 cms/test/ops.test.mjs                   |   9 +-
 cms/test/photo-delete-manifest.test.mjs |  90 ++++
 cms/test/photoops.test.mjs              | 213 +++++++++
 cms/views/ui.mjs                        |  69 +--
 scripts/validate-recipes.mjs            |   4 +-
 tools/qa/e2e-1.mjs                      |  20 +-
 tools/qa/e2e-v5-gallery.mjs             | 316 ++++++++++++++
 tools/qa/run-v5-gallery.sh              |  44 ++
 tools/qa/seed-admin-fixture.mjs         |   7 +-
 24 files changed, 2013 insertions(+), 289 deletions(-)
```

## Implementation discovery (v5 vs main)
- New modules:
  - `cms/lib/photoops.mjs` (group trash/untrash, roles, transfer, recipe search, impact);
  - `cms/lib/photostore.mjs` (manifest entries, trash notes, media-row restore);
  - `cms/routes/photos.mjs` (v5 API, trash thumbnails);
  - `cms/public/trash.js`.
- `gallery.js` was rewritten in place. The old drag logic was replaced, not duplicated. `editor.js` keeps
  `sortable` only for ingredients and steps.
- Architecture is preserved: Markdown + photos per recipe, SQLite `media_assets`/`audit_events`, the
  trash folder, and RBAC as a route table (default deny).
- **No new dependencies. No new migration.**
- Findings from code inspection:
  - `POST /admin/api/recipes/:slug/photos/impact` is not called by the client, which computes the
    impact locally from `S.d` (unused API route, P3).
  - The old per-photo `.pcard` grid stays as the "details" form. It is a second representation of the
    same photos, intentional but worth noting.
  - No `console.log`, `debugger` or TODO in the new code.
  - Test-only values (`owner@example.test`, a random password) live only in `tools/qa`.
