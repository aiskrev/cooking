# 03 — Design system notes (v5 additions)

v5 reuses the existing admin tokens in `cms/public/admin.css`: `--accent`, `--copper`, `--ink`, `--bg`,
`--surface`, `--surface-2`, `--line`, `--muted`, `--bad`, `--bad-bg`, `--radius`, `--shadow`,
`--font` and `--serif`. No new colours were introduced.

| Component | Classes | Notes |
|---|---|---|
| Gallery grid | `.vgal[data-size][data-fit]` | `repeat(auto-fill, minmax(min(var(--min),100%),1fr))` — never overflows its column |
| Photo card | `.vcard`, `.sel`, `.is-cover`, `.dragging`, `.armed` | A container-query host (`container-type: inline-size`) |
| Card actions | `.vacts`, `.vbtn` (`.vi` icon + `.vl` label) | Labels hide at ≤ 260 px card width; min-height 40 px |
| Drag affordances | `.vhandle` (44×36), `.vmarker`, `.vghost` | `touch-action: none` on the handle, `pan-y` on the image |
| Save state | `.gal-save[data-state=saved\|saving\|pending\|error]` | Paired with a polite live region |
| Selection bar | `.gal-selbar` | Sticky; also reused on the trash page (`.trash-bar`) |
| Toast with an action | `.toast .toast-act` | `toastAction(msg, {label, onAction, ms})` in `admin.js` |
| Viewer / picker | `dialog.viewer`, `dialog.picker`, `.pk-item[aria-selected]` | Native `<dialog>`, so Esc and the focus trap come from the browser |
| Trash cards | `.tgrid`, `.tcard`, `.tchk` | 24 px checkboxes |
| Navigation | `.nav-groups`, `.nav-h`, `.side-search`, `dialog.cmdk` | Grouped sidebar and the Ctrl+K palette |

Minimum touch target in cards: 24×24 CSS px. This is checked by the browser test on a 390 px viewport.
`prefers-reduced-motion` turns off the card and viewer transitions.
