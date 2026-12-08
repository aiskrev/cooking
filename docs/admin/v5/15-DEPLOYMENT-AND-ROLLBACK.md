# 15 — Deployment and rollback

**Not deployed.** Production deployment requires the owner's explicit approval.

## What the release contains
- Code only: `cms/**` and `scripts/validate-recipes.mjs`.
- **No database migration.**
- **No change to recipe content.**
- The trash gains a `.meta/` folder of JSON notes for deletes made after the release. Older trash items
  keep working without notes.

## Order of operations (proposed)
1. Merge PR #67 (the publish-blocker fix) first, or together with this branch, which contains it.
2. Take a backup (Admin → Резервни копия, or `node cms/cli.mjs backup`).
3. Build and restart only the `cms` service (`docker compose build cms && docker compose up -d cms`).
   The public `web` container does not change.
4. Smoke check as the owner. Open a recipe with many photos, then:
   - drag one photo and wait for "Записано";
   - Ctrl+Z;
   - delete and "Отмени";
   - open Кошче;
   - Ctrl+K.
5. Run `node scripts/validate-recipes.mjs` in the container. Stale manifest entries from before #67
   now show as warnings, not errors.
6. Publish the site once to confirm the publish blocker is gone.

## Rollback
- Redeploy the previous `cms` image tag. No data migration needs reverting.
- Notes in `trash/<slug>/.meta/` are ignored by the old version. Restoring through the old UI still
  works, with a placeholder alt, as before.
- Order and role changes made with v5 are ordinary recipe writes with revisions. They stay valid under
  the old version.
