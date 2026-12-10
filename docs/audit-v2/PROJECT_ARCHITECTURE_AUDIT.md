# PROJECT_ARCHITECTURE_AUDIT — Phase 0

Evidence date: 2026-12-10. Branch `fix_recipes_sitewide_fixes`, base `origin/main` 5360830.
Everything below was read from the repository; items not verifiable from the repository are marked **NOT VERIFIED**.

## 1. Actual architecture

Hybrid: **statically generated public site** (Astro 7, output in `dist/`, served by Caddy) plus a **separate dynamic Node service**
(Hono 4 + `@hono/node-server`, SQLite via built-in `node:sqlite`) that edits content and builds new static releases.
No Next.js, React, Express or Prisma exists.

```
Browser
  │ HTTPS
  ▼
Caddy on the VPS host (TLS, Cloudflare origin cert; config lives on the server, NOT in this repo)   NOT VERIFIED here
  │  127.0.0.1:8081
  ▼
Caddy container "web"  (deploy/Caddyfile.prod, :8080)
  ├── static files  ──►  volume "releases":/srv  ──► /releases/current -> /releases/<stamp>/   (Astro output, immutable per release)
  └── /admin, /api  ──►  container "cms" :3000   (cms/server.mjs → cms/app.mjs, Hono)
                           ├── SQLite + sessions + audit/accounts  ──► volume cms-data:/data
                           ├── recipe content (authoritative)       ──► ./src/content/recipes/<slug>/{index.md,index.en.md,photos/,manifest.json} (bind mount)
                           ├── translations store                   ──► translations/ (sourceHash per EN file)
                           └── publish (cms/lib/publish.mjs): copy content → astro build → checks → new /releases/<stamp>
                                                                 → atomic symlink switch of /releases/current (last 2 kept)
```

## 2. Component inventory

| Component | Path | Technology | Responsibility | Inputs → outputs | Security boundary | Tests | Deployment |
|---|---|---|---|---|---|---|---|
| Public site | `src/pages`, `src/layouts/Base.astro`, `src/components`, `src/lib`, `src/i18n` | Astro 7, Pagefind | BG/EN pages, SEO, JSON-LD, hreflang, search | `src/content/recipes` → `dist/` | static, no auth | `scripts/check-*.mjs` | built by publish into `/releases` |
| Content (authoritative) | `src/content/recipes/<slug>/` | Markdown + YAML frontmatter, per-language file | 314 recipes × 2 languages | CMS/CLI writes → build reads | filesystem bind mount | `scripts/validate-recipes.mjs`, `cms/test/bilingual-content.test.mjs` | bind mount on VPS |
| CMS app | `cms/app.mjs`, `cms/server.mjs` | Hono | routing, session/CSRF middleware | HTTP → HTML/JSON | cookie session, CSRF (`app.mjs:77-79`), RBAC | `cms/test/*.test.mjs` (27 files) | container `cms` |
| CMS routes | `cms/routes/*.mjs` (13 files, ~185 handlers) | Hono | auth, accounts, recipes API, photos, workflow, lifecycle, cuisines, ops, public community | | role checks via `cms/lib/rbac.mjs` | rbac, auth, accounts, workflow, v6-lifecycle … | |
| CMS UI | `cms/views/ui.mjs`, `cms/public/*.js|css` | server-rendered HTML + vanilla JS | admin pages | | CSP/CSRF | acceptance.test | |
| Persistence | `cms/lib/db.mjs` | SQLite (WAL, FK on) | users, sessions, workflow, audit, community | | `/data` volume | accounts, backup tests | volume `cms-data` |
| Recipes/photos | `cms/lib/recipes.mjs`, `photos.mjs`, `photoops.mjs`, `photostore.mjs`, `media.mjs` | Node + Sharp | CRUD, image ops, derivatives | | path allow-listing | photos, photoops, media | |
| Lifecycle | `cms/lib/lifecycle.mjs` | Node | trash / restore / purge / archive / publish state / bulk (max 200) | | RBAC | v6-lifecycle.test | |
| Publish | `cms/lib/publish.mjs` | Node `spawn` | release build + atomic switch | | server-side only | ops.test, acceptance | `/tmp/wmloop.sh` on server for large runs |
| Translations | `cms/lib/translations.mjs`, `scripts/translations.mjs`, `scripts/lib/translation.mjs` | Node | EN files tied to BG `sourceHash` | | | translation.test | |
| Backup | `cms/lib/backup.mjs`, `cms/cli.mjs backup/verify-backup` | Node | DB + optional content backup | | | backup.test | |
| Reverse proxy | `deploy/Caddyfile.prod`, `deploy/Caddyfile.cms`, `deploy/Caddyfile.snippet` (example template, placeholder domain) | Caddy 2 | headers, caching, routing | | host Caddy outside repo | — | compose |
| CI | `.github/workflows/release.yml` (manual), `.github/workflows/ci.yml` (new, PR) | GitHub Actions | | | | — | |
| Deploy | `infra/deploy/recipes-deploy*`, `docker-compose.prod.yml`, `Dockerfile` | Docker | | | | — | VPS |

## 3. How a CMS edit becomes public

1. Edit/save writes the markdown files in `src/content/recipes/<slug>/` (draft state is kept in content + SQLite).
2. Public visibility changes **only after publish**: `publish.mjs` builds a new Astro release in a separate folder, runs checks, then atomically
   re-points `/releases/current`. The live site is never modified in place.
3. No Git operation and no external service is part of the CMS publish. **Unverified in this phase:** the exact publication-state values shown in the UI
   (Phase 3 task).

## 4. Corrections to the previous execution

- `deploy/Caddyfile.snippet` is an **example template** for a placeholder domain (`recepti.example.bg`); production headers come from `deploy/Caddyfile.prod`
  (which sets no HSTS) and the host Caddy (not in the repo). The `includeSubDomains` edit made earlier therefore had no effect on production and its
  safety could not be verified → **reverted**. HSTS on production is **NOT VERIFIED from the repository**; it must be checked on the live host (read-only `curl -I`).
- The earlier background dependency verification never ran (`mkdir: missing operand` in its log). Re-run in progress — see `PHASE1_VALIDATION.md` when complete.
