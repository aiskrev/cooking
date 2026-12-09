# 12 — Browser test results

## Environment (isolated, never production)
`bash tools/qa/run-v5-gallery.sh 3`:
- A fresh Docker network per run, an **empty** content dir and a **temporary** `DATA_DIR`. The
  `cms/`, `tools/` and `scripts/` folders from this branch are mounted into the `recipes-cms:prod`
  image.
- Seed (`tools/qa/seed-admin-fixture.mjs`): a test owner (random password, never printed), recipe
  `test-priemen-test` with 10 numbered photos and recipe `test-vtora-retsepta` with 3 photos. Both
  recipes use the same file names, so the name-collision path is exercised.
- Browser: Chromium (playwright-core) in `recipes-qa:latest`.
  - Desktop context: 1440×900.
  - Mobile context: 390×844, `hasTouch`, `isMobile`, DPR 2. Real touch events are sent with CDP
    `Input.dispatchTouchEvent`.
- After each repetition, `scripts/validate-recipes.mjs /content` checks integrity.

## Result: 3 consecutive repetitions, each from clean data
| Repetition | Checks | Time | validate-recipes |
|---|---|---|---|
| 1 | **57/57** | 25.5 s | 0 errors |
| 2 | **57/57** | 26.5 s | 0 errors |
| 3 | **57/57** | 25.4 s | 0 errors |

Raw results: `evidence/v5-gallery-run{1,2,3}.json`, `evidence/validate-run{1,2,3}.txt`. Screenshots
(repetition 3): `evidence/v5-run3-*.png`.

## Checks (in order)
1. Login. 2. The gallery shows 10 photos. 3. Cards use the 640 px rendition.
4. **Mouse drag 10 → 1** (with edge auto-scroll). 5. Autosave state reaches "Записано". 6. The server
   has the new order.
7. Ctrl+Z restores the previous order. 8. … and on the server. 9. Ctrl+Shift+Z re-applies it.
   10. … and on the server. 11. The order survives a reload.
12. A click opens the viewer. 13. "Снимка 2 от 10". 14. → goes to the next photo. 15. Esc closes it.
16. The selection bar appears. 17. It shows the count (2). 18. The group moves to the end in the same
    order. 19. … and is saved.
20. Alt+→ moves the focused photo.
21. Cover changed on the server. 22. Changing the cover does not move the photo.
23. An ordinary photo is deleted without a modal. 24. It disappears from the gallery. 25. A toast with
    "Отмени" appears. 26. "Отмени" restores the photo to the same place on the server.
27. Deleting the cover explains the new cover. 28. Cancel deletes nothing.
29. Group delete of 2 photos. 30. "↶ Отмени" restores both to their places.
31. Move removes the photo from the source. 32. The target has +1. 33. A same-name file is renamed.
34. Copy leaves the source unchanged. 35. The target has +1.
36. "Още" → position 4. 37. Rotate 90° refreshes the thumbnail. 38. The replace dialog compares
    "сега / нова". 39. Replace keeps the place and name.
40. An upload appears in the gallery. 41. It is flagged "Без описание". 42. The badge focuses that
    photo's alt field.
43. A change from a second tab gives a clear conflict message. 44. After the merge, the server and the
    screen agree.
45. The trash lists the deleted photos. 46. A card shows the recipe, alt, who deleted it and the old
    position. 47. A thumbnail is shown. 48. The search filters. 49. "Върни избраните" restores the
    exact positions.
50. **Phone: a finger drag from the handle moves the photo.** 51. No horizontal scroll. 52. All card
    targets are ≥ 24 px.
53. The menu is grouped. 54. Ctrl+K opens the palette. 55. Enter opens the found recipe.
56. Deleting without login is refused (401).
57. No console errors (environment-only messages excluded — see below).

## Bugs found and fixed by this test
| # | Found | Fix |
|---|---|---|
| 1 | Cards overflowed their grid column (the image and the buttons under the next card); on the phone the handle was hidden under the neighbouring card | `minmax(min(var(--min),100%),1fr)`, `min-width:0` and a container query that collapses labels to icons |
| 2 | Dragging to a target outside the viewport was impossible (scrolling only happened on pointer moves) | rAF edge auto-scroll while the pointer rests near an edge |
| 3 | Trash thumbnails returned 404 (an escaping error in the name regex) | Fixed the regex |
| 4 | Trash page crashed (`no such column: name`) | Use `display_name` |
| 5 | Bulk restore put photos in the wrong order when a later position was restored first | Sort by the old position; regression test added |
| 6 | Checkboxes were 22 px (below the 24 px target) | 24 px (26 px on phones) |

## Excluded console messages (environment only)
- `Cross-Origin-Opener-Policy header has been ignored`: the test origin is `http://cms:3000`
  (not HTTPS, not localhost).
- 404 for `/fonts/*.woff2`: in a real installation, fonts are served by the web container; only the
  CMS runs here.
- The expected 409 from check 43.

## Not executed
- `tools/qa/e2e-1.mjs` (the full-stack editor e2e). It was updated for the new gallery (C10 keyboard
  reorder, C11 drag on the image, opening the photo-details section) but **not run**, because it
  needs the full web+CMS compose stack. **NOT VERIFIED.**
- A CMS **restart** in the middle of a session, and logout/login persistence across a restart:
  **NOT VERIFIED**. Persistence across a reload is covered (check 11).
- BG/EN public preview of the reordered photos: **NOT VERIFIED** in the browser. The EN meta sync is
  covered by the unit tests.
