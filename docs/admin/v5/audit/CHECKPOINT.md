# CHECKPOINT — strict V5 audit

Worktree `D:\Projects\recipes-v5audit`, branch `audit/admin-cms-v5-verification-remediation`.
It is based on `feature/admin-cms-v5-premium-ux` @ 08becd8 (PR #68).

Scratch: `C:\Users\aiskr\AppData\Local\Temp\claude\s\615440332050\scratchpad\audit`.
- `v5-prompt.md` is the original prompt.
- `items.mjs <from> <to> <width>` prints the items of a section range (run it in recipes-cms:prod with the scratch dir mounted at /s).

## Side task (separate from the audit)
Deploy PR #67. The owner said "Да, пусни #67" on 2026-12-08. It is BLOCKED because the SSH agent at
`/c/Users/aiskr/.ssh/acs-agent.sock` has no identity; the owner must run ssh-add.

Steps once unblocked:
1. Merge #67 (squash).
2. Build `recipes-cms:prod` from main.
3. Tag the old image as prev; back up on the server.
4. `docker save | gzip | ssh … docker load`.
5. `sudo git fetch/merge` in /opt/recipes.
6. `docker compose up -d --no-deps cms`.
7. Health check, then run `validate-recipes` in the container.

## Phase status
| Phase | State |
|---|---|
| 1 Requirements recovered | DONE — `ORIGINAL-V5-REQUIREMENTS.md` (full, 50 sections, 882 list items) |
| 2 Git baseline | next |
| 3 Isolated QA env | exists: `tools/qa/run-v5-gallery.sh` (Docker network, temp content/data, seed fixture) |
| 4 Inventory before | todo (read-only over D:/Projects/recipes main content) |
| 5 Existing suites | todo (`run-cms-tests.sh`, validate, translations:check; build is heavy) |
| 6–11 Browser audit | todo: new `tools/qa/audit-v5.mjs` with fixtures A (10 photos; cover IMG10, hero 09, social 08, step 04, BG+EN), B (5), C (collision, duplicate content, crop), 1-photo and 50-photo |
| 12–15 | todo |
| 16 Initial report | todo |
| 17 Fixes | todo |
| 18–21 | todo |

## Gaps already identified from the requirements (initial audit candidates)
- §13/§14: drag from the card body (not only image/handle) is not supported; there is no visible "Премести" button on the card.
- §15: the menu has a combined "наляво / нагоре" item, not separate up/down items.
- §17: no Ctrl/Cmd+click toggle; "Изтегли оригинали" (only if authorized) is absent, which is OK.
- §19: the trash shows the internal file name, not the original name; there is no retention period or
  policy text; "Възстанови в друга рецепта" is not implemented.
- §21: check that the viewer's contextual actions include move/rotate/crop/replace.
- §23: storytelling mode (stage titles) is not implemented.
- §24: check the exact status texts (Записване... / Записано / Незапазени промени / Грешка при записването).
- §26: upload — no incoming previews, no arranging before finalising, no natural-sort option, no
  retry/cancel (only the old per-file rows).
- §28: only one rotate direction; crop presets need checking.
- §29: the media library was not redesigned (the old grid, filters and pagination remain).
- §30: the palette lacks categories, cuisines and drafts commands.
- Viewer, preview BG/EN, logout/login, restart, staging publish, backup restore, axe, perf: not tested yet.

## Progress log
- Phase 2 DONE: `00-BASELINE.md`. Finding: the `photos/impact` route is unused by the client (P3).
- Phase 4 DONE: `tools/qa/audit-inventory-v5.mjs` → BEFORE CSV/JSON. 314 recipes (312 published, 2 drafts),
  3403 photos, 0 broken references, 0 duplicates, 2 order gaps (pre-existing). Run time 84 s.
- Phase 5 DONE: `INITIAL-TEST-RESULTS.json`. 202/202 CMS tests, validate OK, translations OK. The
  dist-based checks need a build: NOT VERIFIED.
- Phase 6 DONE (tooling): `tools/qa/seed-audit-fixtures.mjs`, `audit-v5.mjs` (harness, PHASE=main|post),
  `audit-v5-main.mjs` (~120 checks: NAV, GAL, MOVE, UNDO, SEL, ROLE, DEL, DEP, BULK, XMOVE, XCOPY, AUTO, CONC, VIEW,
  UPL, REPL, EDIT, TRASH, RBAC, SEC, A11Y, RESP, TOUCH, PERF, PREV, AUDIT), `audit-integrity.mjs`, `run-v5-audit.sh`
  (seed → main → docker restart → post → integrity → validate). Output: `qa-output/admin-v5-audit/<pass>/` (gitignored).
- Phase 7: initial run ×1 started (before any fix). Early findings while it runs:
  - D-01 (P1) drop marker is a full grid cell → cards reflow under the pointer during drag; a drop on the right
    half of a card in the same row lands one place early (MOVE-004).
  - D-02 (P2) no Ctrl/Cmd+click selection; Ctrl+click on the photo opens the viewer (SEL-009).
  - D-03 (P2) hero/social delete confirmation does not explain the consequence (DEP-002/003, BULK-001).
  - D-04 (P3) card button labels hidden at the default size on 1440 px (icon-only ★ 🗑 ⋯) (GAL-002).
  - Test-harness fix: gallery checks now resync the expected order from the server before each check
    (the first run cascaded after MOVE-004). The initial run's raw output is kept as-is. SSH agent still empty at that time → #67 deploy still BLOCKED.
