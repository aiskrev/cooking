# 09 — Performance report

What was done:
- Gallery cards use a **640 px WebP card rendition** (`/admin/media/card`) instead of the 1200 px
  photo, with `loading=lazy` and `decoding=async`. The viewer loads 1200 px only on demand.
- The recipe picker and the Ctrl+K palette use 360 px thumbnails. Search is debounced (180 ms / 150 ms)
  and stale responses are discarded.
- Trash thumbnails are generated on request at 360 px with `Cache-Control: private, max-age=300`.
- Drag hit-testing runs only on pointer moves; edge auto-scroll runs on `requestAnimationFrame` only
  while a drag is active and is cancelled on drop.

Measured: the full 57-check browser run, including logins, uploads, a second tab and a mobile context,
takes **24.7–25.6 s** per repetition in Docker (see `evidence/v5-gallery-run*.json`).

**Not measured (NOT VERIFIED):**
- time-to-interactive of the editor with a large recipe (50+ photos);
- Lighthouse scores;
- server-side thumbnail cost under load.

Recommended before production: open a real recipe with the most photos (production has recipes with
30+ photos) and check the scroll and drag smoothness.
