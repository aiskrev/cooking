# 07 — Autosave and concurrency

## Autosave
- Order changes are debounced for **450 ms** and sent with `PUT /photos/layout` together with
  `expectedMtime`.
- Only one request is in flight; changes made meanwhile are queued and sent after it.
- States: `pending` → `saving` → `saved` ("Записано HH:MM"). On a network error the state shows
  "Няма връзка – подредбата не е записана" with a **"Опитай отново"** button.
- `beforeunload` warns while the order is unsaved or a request is in flight.
- Role, trash and transfer calls first flush a pending order save (`await flush()`), so they are
  applied to the current server state.

## Concurrency
- Every write carries the `mtime` the client last saw. The server answers **409** if the recipe
  changed meanwhile.
- The gallery then asks: "Рецептата е променена от друг раздел или потребител… Да се запише ли вашата
  подредба върху новата версия?"
  - **Yes:** merge your order with the server's current files. Photos added elsewhere go to the end;
    photos deleted elsewhere are dropped. Then save.
  - **No:** reload.
- Recipe text keeps its existing save conflict handling. The gallery only updates `S.mtime`, so the
  next "Запази" does not raise a false conflict.
- Undo is per page session. After a reload the history starts empty; the revision list ("По-стара
  подредба от историята") restores an older order from revisions.

**Evidence:** `photoops.test.mjs` (409 test). Browser test step 13: a second tab changes the order
→ the first tab gets the conflict dialog → after the merge, server and screen agree.
