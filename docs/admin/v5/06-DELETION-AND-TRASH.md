# 06 — Deletion and trash

## What a delete stores
`moveToTrash` (`cms/lib/media.mjs`) moves the published file to `data/trash/<slug>/<ts>-<file>`. It
also writes a sidecar note to `trash/<slug>/.meta/<name>.json`:

```json
{ "v": 1, "slug": "…", "file": "…", "at": 0, "manifest": {…}, "media": {…},
  "bg": { "alt": "…", "caption": "…", "order": 3 }, "en": {…}, "roles": ["cover"], "steps": [0], "carousel": false, "by": 1 }
```

It then:
- takes the entry out of `manifest.json` and returns it;
- deletes the `media_assets` row (a copy is kept in the note);
- removes the EN meta.

The recipe therefore never points to a missing file. This was the publish blocker, fixed in PR #67.

## Restore
`restoreTrashed(ctx, slug, name, userId, { reclaimRoles })` puts back:
- the file, at its old position;
- the BG and EN meta;
- the manifest entry;
- the media row;
- the step link;
- the carousel membership (≤ 10).

The cover/hero/social roles come back only if they are still free, or always when undoing
(`reclaimRoles`). Legacy items without a note restore with the placeholder alt, as before.

**Bulk restore** (`restore-bulk`) sorts the items of one recipe by their old position before
restoring. Without that, a later position could be inserted before an earlier one is back. This was
found by the browser test and is covered by a regression test.

## UI rules
| Case | Behaviour |
|---|---|
| Ordinary photo | Deleted immediately; toast "Снимката е преместена в кошчето." with **Отмени** (10 s); Ctrl+Z also works |
| Cover / hero / social / step-linked | Confirmation that names the new cover ("новата заглавна ще бъде снимка 02") and the affected steps |
| Several photos | Confirmation "Изтрий N снимки" |
| Permanent deletion | Only on the trash page, only with `recipes.delete`, always confirmed |
