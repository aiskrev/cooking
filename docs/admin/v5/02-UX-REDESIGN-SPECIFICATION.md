# 02 — UX redesign specification (as implemented)

## Principles
- **Photos first.** The photo gallery is the primary surface of the editor. The per-photo text fields
  (alt, caption, provenance, step) move into a collapsible section under the gallery.
- **Direct manipulation, immediate persistence.** Order, roles, delete and transfer are saved to the
  server at once. Recipe text keeps the explicit "Запази".
- **Everything reversible.** Every gallery action has undo/redo. Deleting goes to the trash, with a
  note that lets the photo be restored exactly as it was.
- **Explain consequences before they happen.** The confirmation text appears only when an action has
  side effects: deleting the cover, a step-linked photo, or a group.

## Editor — photo gallery (`cms/public/gallery.js`)

Each photo card contains:
- a selection checkbox (Shift selects a range);
- the number;
- a drag handle ⠿;
- the image (640 px card rendition, lazy);
- badges: ★ Заглавна / Герой / Социална / Стъпка N / Без описание ✎;
- the size;
- the actions ☆ Заглавна, 🗑 Изтрий, ⋯ Още.

On narrow cards (container query, ≤ 260 px) the action labels collapse to icons. The full name stays
in `aria-label` and `title`.

Toolbar:
- photo count;
- save state ("Записано HH:MM" / "Записва се…" / "Незаписано" / error, with "Опитай отново");
- ↶ Отмени / ↷ Върни;
- Избери всички;
- size S/M/L and fit/fill (both remembered in localStorage).

Sticky selection bar ("Избрани: N"): В началото, В края, На позиция…, Премести в друга рецепта,
Копирай в друга рецепта, Изтрий избраните, Премахни избора.

The "Още" menu: move to start/left/right/end/position, full-screen view, hero/social toggle, move/copy
to another recipe, replace, rotate 90°, crop.

| Input | Behaviour |
|---|---|
| Mouse | Press on the image and drag. A click without movement (< 6 px) opens the viewer. |
| Touch | Drag from the handle immediately, or long-press the image for 380 ms and then drag. A plain swipe scrolls the page. |
| Dragging | Ghost preview, drop marker, auto-scroll while the pointer rests near the top or bottom edge, Escape cancels. |
| Keyboard | Arrows move focus; Alt+Arrows / Alt+Home / Alt+End move the photo (or the selected group); Space selects; Enter opens the viewer; Delete deletes; Ctrl+Z / Ctrl+Shift+Z undo / redo. |

## Trash (`/admin/media/trash`)
- Card grid with a thumbnail, the recipe title, the alt, "Изтрита <date> от <user>", the size and
  "беше № N".
- Badges for the former roles and steps. Legacy items (no note) get the badge "стар запис".
  Superseded files from "replace" get "Стара версия (заменена)".
- Search, select visible, "Върни избраните", and "Изтрий окончателно избраните" (only with
  `recipes.delete`).

## Shell
- The sidebar is grouped: Съдържание, Подредба, Публикуване, Общност, Проверки, Система.
  "Кошче за снимки" is in the menu.
- **Ctrl+K command palette** on every admin page:
  - recipes by BG/EN title, slug, category or cuisine, with a cover thumbnail;
  - menu pages, filtered by the user's permissions (the menu already is).

## Not in scope of this delivery (see 16)
Recipe library card/table modes, editor tabs, a dashboard with quick actions, a new global media
library, restoring into a different recipe, and real-time presence.
