# 13 — Before / after

"Before" counts come from the baseline code paths (see 01). "After" counts come from the steps the
browser test actually performs.

| Task | Before | After |
|---|---|---|
| Move photo 10 → 1 and keep it | 9 clicks on ◀ (or a drag on a small handle) **+ "Запази"** | **1 drag** on the photo, saved automatically |
| Undo a reorder | Not possible (reload and lose other edits) | **Ctrl+Z** or "↶ Отмени", synced to the server |
| Delete one photo | Click + modal, no undo | **1 click**, "Отмени" in the toast |
| Delete 5 photos | 10 clicks (5 × click + modal) | 5 ticks + "Изтрий избраните" + confirm = **7** |
| Recover a deleted photo | Media → Trash → find the file name → "Върни" → it lands at the end with a placeholder alt; reattach the step and cover by hand | **"Отмени" (1 click)**, or Trash → tick → "Върни избраните": same place, alt, step and roles |
| Make cover | Radio + "Запази" (2) | **1 click** (☆ Заглавна), saved immediately |
| Move a photo to another recipe | Not supported (≥ 8 steps, provenance lost) | Tick → "Премести в друга рецепта" → type → pick → Move = **5**, provenance kept |
| Look at a photo large | Not available | **1 click** on the photo; arrows and zoom |
| Find and open a recipe from any page | Go to Recipes → search → click (3) | **Ctrl+K**, type, Enter |
| Know what a trash item was | File name and date only | Thumbnail, recipe, alt, who, when and old position |

Visual comparison: `evidence/v5-run3-01-gallery.png` (after). No baseline screenshots were recorded
before the change, so there is no visual "before" image.
