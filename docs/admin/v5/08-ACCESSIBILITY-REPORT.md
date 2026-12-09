# 08 — Accessibility report

| Requirement | Implementation | Evidence | Status |
|---|---|---|---|
| Reorder without a mouse | Alt+Arrows / Alt+Home / Alt+End, the "Още" → position menu, selection-bar buttons | Browser test step 6 (Alt+→), 12б (position) | PASS |
| Undo by keyboard | Ctrl+Z / Ctrl+Shift+Z (not while typing in a field or with a dialog open) | Browser test step 3 | PASS |
| Viewer by keyboard | Enter opens; arrows; Esc closes | Browser test step 5 (opened by click; arrows/Esc by keyboard) | PASS |
| Announcements | `aria-live` region: moves, deletes, restores, selection, save state | Code review | NOT VERIFIED with a screen reader |
| Card semantics | `role=group` with `aria-label` "Снимка i от n, заглавна: alt"; buttons with explicit `aria-label`; menu `role=menu/menuitem` with arrow keys | Code review | PARTIAL (no axe run) |
| Target size | ≥ 24×24 px for card buttons, handle and checkboxes on a 390 px viewport | Browser test step 14 (counted 0 smaller targets) | PASS |
| Reduced motion | `prefers-reduced-motion` disables transitions | Code review | NOT VERIFIED |
| Focus | Native `<dialog>` focus trap; focus returns to the moved card | Code review | PARTIAL |
| Palette | `role=combobox` + `listbox`, `aria-activedescendant` | Browser test 14б (keyboard Enter) | PARTIAL |

An automated axe/Lighthouse run against the new pages was **not** done in this delivery. The existing
`tools/qa/e2e-a11y.mjs` needs the full stack.
