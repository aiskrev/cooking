# 11 — Data integrity report

Invariants that must hold after any photo operation:
1. Every file in `photos/` has BG meta, and every BG meta key has a file.
2. The EN `photos` keys equal the BG keys (`afterSourceSaved` → `syncFromSource`).
3. `manifest.json` has no entry for a missing file.
4. `cover`, `hero`, `social`, `carousel` and `steps[].photo` point only to existing files.
5. The order is 1..n without gaps.
6. Moved or copied bytes are identical (SHA-256), and the original and crop follow the photo.

| Check | Where | Result |
|---|---|---|
| Delete → manifest/EN pruned; restore puts them back | `cms/test/photo-delete-manifest.test.mjs` (6 tests) | PASS |
| Group delete + undo restores the exact order and roles; transfer integrity (SHA, BG/EN, manifest) | `cms/test/photoops.test.mjs` (13 tests) | PASS |
| Bulk restore in reverse selection order | `photoops.test.mjs` (new regression) | PASS |
| `validate-recipes` on the test recipes after all 57 browser actions | `tools/qa/run-v5-gallery.sh` → `evidence/validate-run*.txt` | 0 errors in each repetition (2 warnings: the seeded test recipes have no `manifest.json`, by design of the seed) |
| `validate-recipes` on the real content (314 recipes, 3403 photos), on the fix branch | Run during PR #67 | 0 errors, 0 warnings |

**Production note.** The live content may still contain stale manifest entries from deletes made before
PR #67. With the fix, `validate-recipes` reports them as *warnings* instead of errors, so they no
longer block publishing.
