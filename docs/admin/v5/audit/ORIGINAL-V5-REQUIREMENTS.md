# ORIGINAL V5 REQUIREMENTS — immutable baseline

Source: the owner message of 2026-12-08T14:30:53Z in the Claude Code session transcript (`19fd4a67-…jsonl`), extracted verbatim by script (48 332 characters, 50 sections, all present — nothing is missing). Do not edit below the line.

---

действай по всички задачи + 


# MASTER IMPLEMENTATION PROMPT

## ADMIN CMS V5 — PREMIUM USER EXPERIENCE, VISUAL MEDIA MANAGEMENT & EDITORIAL PRODUCTIVITY

**Project:** Bulgarian Taste Michelin — Български вкус Мишлен

**Repository:** https://github.com/aiskrev/cooking

**Production website:** https://recipes.ai-commercestudio.com

**Administration:** https://recipes.ai-commercestudio.com/admin

**Priority:** HIGH

**Primary objective:** Transform the existing administration panel into an exceptionally intuitive, modern, visually polished and user-friendly culinary Content Management System.

---

# 01. YOUR PROFESSIONAL ROLE

Act simultaneously as a:

- Principal Product Designer
- Senior UI/UX Architect
- Senior Frontend Engineer
- Senior Full-Stack Engineer
- Digital Asset Management Architect
- Accessibility Specialist
- Human-Computer Interaction Specialist
- Senior QA Automation Engineer
- Application Security Architect
- Professional Editorial CMS Product Owner

You are responsible for the complete implementation, not merely recommendations, screenshots, mockups or architectural proposals.

Think from the perspective of a non-technical website owner who manages thousands of culinary photographs and hundreds or thousands of recipes.

The owner must not need to understand Markdown, JSON, YAML, SQLite, Git, Docker, HTTP APIs or filesystem structures when performing routine administrative work.

---

# 02. OWNER FEEDBACK

The existing administration panel is a good starting point.

Its technical architecture and implemented functionality must be preserved.

However, its current usability requires substantial improvement.

The owner explicitly requires:

1. Extremely easy movement and rearrangement of photographs.
2. Extremely easy deletion of individual photographs.
3. Bulk selection and deletion of photographs.
4. Movement of photographs between recipes.
5. Intuitive visual interaction.
6. A substantially more user-friendly administration panel.
7. Faster recipe management.
8. Faster photo management.
9. Clearer navigation.
10. A premium, professional administration experience.

The target is a dramatic improvement in usability, equivalent to making the administration panel approximately ten times easier to use in everyday workflows.

Do not interpret this as an arbitrary performance metric.

Measure improvements through task completion time, number of interactions, error rates, discoverability and user experience.

The system must feel like a mature commercial CMS rather than a collection of technical administration forms.

---

# 03. EXISTING IMPLEMENTATION — MANDATORY DISCOVERY

Before changing anything, inspect the latest repository state.

Inspect at minimum:

- cms/app.mjs
- cms/server.mjs
- cms/routes/pages.mjs
- cms/routes/api.mjs
- cms/routes/ops.mjs
- cms/routes/workflow.mjs
- cms/routes/cuisines.mjs
- cms/public/admin.css
- cms/public/admin.js
- cms/public/editor.js
- cms/public/gallery.js
- cms/public/ops.js
- cms/public/cuisines.js
- cms/views/ui.mjs
- cms/views/preview.mjs
- cms/lib/media.mjs
- cms/lib/photos.mjs
- cms/lib/library.mjs
- cms/lib/recipes.mjs
- cms/lib/workflow.mjs
- cms/lib/rbac.mjs
- cms/lib/publish.mjs
- cms/lib/backup.mjs
- cms/lib/zipimport.mjs
- cms/lib/translations.mjs
- cms/migrations/
- cms/test/
- docs/admin/
- docs/admin/audit/

Inspect previously implemented PRs, particularly:

- PR #57 — Admin CMS v2
- PR #58 — Audit remediation
- PR #59 — CLI correction
- PR #60 — Admin CMS v3
- PR #61 — Admin CMS v4

Verify whether these components have changed in subsequent commits.

Do not assume documentation reflects the latest implementation.

Inspect the actual code and running application.

Identify all existing functionality that can be reused.

Do not create a second CMS.

Do not replace working modules unnecessarily.

Do not introduce a new frontend framework merely for aesthetic reasons.

Prefer extending the existing architecture unless a migration is demonstrably necessary and separately approved.

---

# 04. NON-NEGOTIABLE CONTENT PROTECTION

The project contains valuable existing recipes and photographs.

Under no circumstances:

- Delete existing photographs accidentally.
- Overwrite original photographs.
- Remove recipe content.
- Alter culinary ingredients or quantities.
- Modify cooking temperatures or cooking times.
- Change culinary preparation instructions.
- Change public recipe slugs without explicit approval.
- Break Bulgarian or English translations.
- Lose existing image associations.
- Change existing photograph order as a side effect of migration.
- Break existing public URLs.
- Remove working administration functionality.
- Bypass authentication.
- Disable authorization checks.
- Expose private originals.
- Commit passwords, tokens or secrets.
- Publish test recipes to production.
- Introduce paid dependencies without approval.

Create a baseline inventory before implementation.

Record:

- Number of recipes.
- Number of Bulgarian versions.
- Number of English versions.
- Number of photographs.
- Image checksums.
- Recipe associations.
- Current gallery order.
- Cover associations.
- Hero associations.
- Social image associations.
- Step image associations.
- Existing categories.
- Existing cuisines.
- Existing revisions.

All unexplained differences after migration are release blockers.

---

# 05. UI/UX BASELINE AUDIT

Start by launching the existing administration application in an isolated development or QA environment.

Inspect every page through a real browser.

Use Playwright or an equivalent browser automation framework.

Capture screenshots of the current interface.

Evaluate:

- Navigation clarity.
- Information architecture.
- Visual hierarchy.
- Typography.
- Spacing.
- Button placement.
- Discoverability of functionality.
- Unnecessary clicks.
- Unnecessary scrolling.
- Unclear labels.
- Hidden controls.
- Modal usability.
- Mobile usability.
- Tablet usability.
- Loading feedback.
- Error handling.
- Accessibility.
- Keyboard navigation.
- Photo management.
- Recipe management.

Record the current workflow for:

1. Opening a recipe.
2. Finding its photographs.
3. Moving photograph 10 to position 1.
4. Deleting photograph 5.
5. Selecting a different cover.
6. Uploading ten photographs.
7. Saving changes.
8. Previewing the recipe.
9. Publishing changes.

Measure baseline click counts and task completion times under reproducible conditions.

Create:

`docs/admin/v5/01-UX-BASELINE-AUDIT.md`

Include actual screenshots, findings and improvement priorities.

---

# 06. NEW DESIGN DIRECTION

Create a premium editorial CMS experience.

Visual inspiration may come from:

- Apple Photos — visual media management.
- Adobe Lightroom — photographic workflows.
- WordPress — familiar content administration.
- Shopify Admin — practical navigation and operational workflows.
- Notion — clarity and minimalism.
- Linear — responsive interaction and information hierarchy.
- Sanity Studio — structured content editing.

Do not clone proprietary designs.

Use these products only as usability references.

Create an original interface appropriate for a premium culinary brand.

The interface must be:

- Modern.
- Minimalist.
- Elegant.
- Fast.
- Highly legible.
- Consistent.
- Visually organized.
- Responsive.
- Accessible.
- Desktop-first for content administration.
- Fully functional on tablets and mobile devices.

Avoid:

- Excessive cards.
- Excessive borders.
- Excessive shadows.
- Oversized headings.
- Unnecessary gradients.
- Decorative animations.
- Tiny icons.
- Tiny photographs.
- Excessive confirmation dialogs.
- Endless vertical forms.
- Developer terminology visible to the owner.

---

# 07. ADMINISTRATION DESIGN SYSTEM

Create or consolidate reusable design tokens.

Include:

- Primary colors.
- Neutral colors.
- Background colors.
- Surface colors.
- Border colors.
- Text colors.
- Success states.
- Warning states.
- Error states.
- Destructive action colors.
- Typography scale.
- Spacing scale.
- Border radii.
- Elevation.
- Focus indicators.
- Icon sizes.
- Control heights.
- Transition durations.

Use a consistent icon system.

Icons must have understandable Bulgarian text labels or accessible tooltips.

Provide:

- Light theme.
- Dark theme.
- System theme.
- Persistent user preference.

All components must remain readable in every theme.

Use semantic HTML and proper accessibility attributes.

Use WCAG 2.2 AA as the target.

---

# 08. GLOBAL ADMINISTRATION LAYOUT

Reorganize the complete administration interface around a consistent application shell.

Implement:

## Left sidebar

Primary navigation:

### Съдържание

- Начало
- Всички рецепти
- Добави рецепта
- Категории
- Национални кухни
- Преводи

### Медия

- Всички снимки
- Качи снимки
- Дубликати
- Кошче

### Публикуване

- Чернови
- За преглед
- Насрочени публикации
- Публикуване на сайта

### Общност

- Коментари
- Оценки
- Потребители

### Система

- Справки
- SEO
- Резервни копия
- Настройки
- Журнал

Only display sections allowed by the user's permissions.

Avoid exposing modules irrelevant to the current role.

## Top navigation

Include:

- Breadcrumbs.
- Global search.
- Quick creation menu.
- Current build/publication status.
- Notifications.
- Theme switch.
- User profile.
- Logout.

## Sidebar behavior

Support:

- Expanded mode.
- Collapsed mode.
- Active page indication.
- Persistent preference.
- Mobile drawer.
- Accessible keyboard navigation.

---

# 09. NEW ADMIN DASHBOARD

Redesign the dashboard to emphasize useful everyday actions rather than technical system information.

Display actual data:

- Total recipes.
- Published recipes.
- Draft recipes.
- Recipes awaiting review.
- Total photographs.
- Categories.
- National cuisines.
- Pending comments.
- Missing translations.
- Recently edited recipes.
- Recently uploaded photographs.

Add prominent quick actions:

- Нова рецепта
- Качи снимки
- Редактирай последната рецепта
- Продължи чернова
- Управление на снимките
- Импорт на рецепти
- Публикувай промените

Do not invent analytics.

Do not show fabricated data.

Separate advanced system health information from ordinary editorial tasks.

---

# 10. RECIPE MANAGEMENT REDESIGN

Transform the recipe management page into a visual content library.

Provide two presentation modes.

## List mode

Columns:

- Cover thumbnail.
- Recipe name.
- Cuisine.
- Category.
- Number of photographs.
- Language status.
- Publication status.
- Last modification.
- Available actions.

## Card mode

Each card must contain:

- Large cover photograph.
- Recipe title.
- Category.
- Cuisine.
- Number of photographs.
- Publication status.
- Edit action.
- Photo management action.
- Preview action.
- Context menu.

Provide fast switching between list and card modes.

Persist the owner's preference.

Implement search by:

- Recipe title.
- Bulgarian title.
- English title.
- Cuisine.
- Category.
- Ingredient where supported.
- Tags.
- Publication status.

Provide filters:

- Published.
- Draft.
- Archived.
- Missing photographs.
- Missing cover.
- Missing translation.
- Recently modified.
- Cuisine.
- Category.

Support:

- Pagination or efficient virtualization.
- Sorting.
- Persistent filters where appropriate.
- Bulk selection.
- Bulk taxonomy updates.
- Bulk archive with confirmation.

Never delete multiple recipes through an ambiguous action.

---

# 11. RECIPE EDITOR — COMPLETE REDESIGN

Replace unnecessarily long and confusing forms with a logically structured editing workspace.

Use tabs or equivalent sections:

1. Основна информация
2. Продукти
3. Начин на приготвяне
4. Снимки
5. Категории и кухни
6. Преводи
7. SEO
8. Публикуване
9. История

The photo management tab must be easily discoverable.

Provide a persistent top action bar.

Display:

- Recipe name.
- Current publication status.
- Unsaved changes indicator.
- Last successful save.
- Save button.
- Preview button.
- Publish action, when authorized.

The save controls must remain accessible while scrolling.

Warn before navigating away if there are unsaved changes that have not been safely persisted.

Preserve all existing recipe fields.

Do not silently remove advanced functionality.

Place advanced fields inside expandable sections when appropriate.

---

# 12. HIGHEST PRIORITY — VISUAL PHOTO MANAGEMENT

This is the most important component of the entire assignment.

The owner works extensively with recipes containing approximately ten photographs representing a complete culinary process.

Typical sequence:

01 — Ingredients

02 — Mise en place

03 — Preparation

04 — Cooking

05 — Further preparation

06 — Cooking technique

07 — Macro detail

08 — Plating

09 — Finishing

10 — Final hero photograph

The number of photographs must remain flexible.

The system must support recipes with fewer or more photographs.

The owner must be able to manage the complete photographic story visually.

Do not force the owner to edit filenames, order numbers, JSON arrays or database fields.

---

# 13. NEW VISUAL PHOTO GALLERY

Redesign the photo gallery as a professional visual asset manager.

Each photograph must have its own clearly defined card.

Each card must display:

- Large photograph preview.
- Current sequence number.
- Selection checkbox.
- Drag affordance.
- Cover indicator.
- Hero indicator when applicable.
- Social image indicator when applicable.
- Step association indicator when applicable.
- Clear delete action.
- Context menu.

Example:

[ PHOTOGRAPH ]

01 — Необходими продукти

[ Премести ] [ Корица ] [ Изтрий ] [ Още ]

Do not hide frequently used actions exclusively inside context menus.

Deletion and movement must be immediately discoverable.

Support configurable thumbnail sizes:

- Малки
- Средни
- Големи

The user must be able to examine photograph details without leaving the editor.

Do not crop thumbnail previews in a way that prevents the user from understanding the actual composition.

Provide a fit/fill preference if appropriate.

---

# 14. DRAG & DROP — MANDATORY IMPLEMENTATION

The owner must be able to grab the actual photograph and move it directly.

Not only a tiny drag handle.

Implement reliable drag-and-drop interaction:

- From the photograph itself.
- From the photograph card.
- From a dedicated drag handle.
- Using mouse.
- Using touch.
- Using supported pointer events.
- Using keyboard alternatives.

Requirements:

1. Drag photograph 10 to position 1.
2. Move photograph 1 to position 10.
3. Move any photograph to any position.
4. Move photographs between rows.
5. Move photographs between columns.
6. Move selected groups.
7. Maintain the relative order within selected groups.
8. Support automatic scrolling during long-distance dragging.
9. Clearly indicate the destination position.
10. Display a meaningful drag preview.
11. Avoid accidental image opening during dragging.
12. Avoid accidental dragging when activating a delete button.
13. Support cancellation with Escape.
14. Preserve selection where appropriate.
15. Prevent accidental duplicate associations.
16. Automatically renumber photographs.

When the owner drops a photograph, the gallery must update immediately.

No full page reload.

No manual manipulation of order values.

No separate technical form.

The ordering must be persisted reliably.

Use the existing gallery implementation where possible.

Inspect and improve `cms/public/gallery.js` rather than duplicating working logic.

---

# 15. ALTERNATIVE MOVEMENT CONTROLS

Drag-and-drop must not be the only way to rearrange photographs.

Provide a visible action menu containing:

- Премести наляво
- Премести надясно
- Премести нагоре
- Премести надолу
- Премести в началото
- Премести в края
- Премести на позиция...

Provide keyboard-accessible alternatives.

These controls must work correctly with responsive gallery layouts.

Allow a direct destination position where helpful.

For example, move photograph 27 directly to position 2.

This is especially important when managing large galleries.

---

# 16. DELETE INDIVIDUAL PHOTOGRAPHS

Every photograph must have a visible trash icon.

The action must be understandable without consulting documentation.

Use Bulgarian labels:

- Изтрий снимката
- Премести в кошчето

Do not permanently destroy the original photograph when the normal delete action is used.

The expected workflow:

1. The owner selects delete.
2. The photograph disappears from the current gallery after a successful operation.
3. The remaining photographs are renumbered automatically.
4. The owner receives immediate feedback.
5. A short-lived Undo action is offered.
6. The deleted photograph remains recoverable from the trash according to the retention policy.

Example notification:

„Снимката е преместена в кошчето. Отмени.“

Use an inline notification or toast.

Avoid unnecessarily interrupting the workflow with a modal for every safely reversible action.

For photographs associated with important recipe roles, clearly display the consequences before removal.

---

# 17. BULK PHOTO SELECTION AND DELETION

Implement a professional multi-selection system.

Support:

- Individual selection.
- Select all visible photographs.
- Clear selection.
- Range selection using Shift where appropriate.
- Multiple selection using Ctrl/Cmd where appropriate.
- Touch-compatible selection.
- Selection count.

When photographs are selected, display a contextual action toolbar.

Actions:

- Премести
- Изтрий избраните
- Премести в друга рецепта
- Копирай в друга рецепта
- Изтегли оригинали — only if explicitly authorized
- Премахни избора

Example:

„Избрани: 5 снимки“

[ Премести ] [ Копирай ] [ Изтрий ]

Bulk deletion must clearly state:

- Number of selected photographs.
- Number of affected recipes.
- Important cover or step associations.
- Whether recovery is possible.

Never execute a global delete because of an ambiguous Select All operation.

---

# 18. SMART DELETION AND DEPENDENCY HANDLING

Before removing a photograph, inspect all references.

Potential dependencies:

- Recipe gallery.
- Cover.
- Hero.
- Social image.
- Recipe steps.
- Bulgarian version.
- English version.
- Previous revisions.
- Other recipes if shared media is supported.
- Published release.
- Cached derivatives.

Deletion from one gallery must not unexpectedly delete an asset used by another recipe.

Distinguish between:

1. Removing a photograph association from the current recipe.
2. Moving an asset to the global trash.
3. Permanently deleting an unreferenced asset.

Use different labels where necessary.

If the photograph is a cover, present a replacement selector or use an explicit, clearly communicated safe fallback.

If the photograph is linked to a preparation step, show the affected step.

If removal would break a required image association, require a safe resolution.

Synchronize shared photo ordering and associations across Bulgarian and English versions according to the existing data model.

No broken references are acceptable.

---

# 19. GLOBAL MEDIA TRASH

Redesign the existing media trash interface.

Display:

- Photograph thumbnail.
- Original filename.
- Original recipe.
- Deletion date.
- Deleted by.
- Recoverability.
- Previous associations when available.
- Remaining retention period.

Provide actions:

- Възстанови
- Възстанови в оригиналната рецепта
- Възстанови в друга рецепта
- Изтрий окончателно

Support bulk restoration.

Permanent deletion must require:

- Appropriate permissions.
- Explicit confirmation.
- Reference validation.
- Audit logging.
- Safe handling of backups and published releases.

Propose a configurable retention policy, with 30 days as the initial suggested default.

Do not automatically purge existing content during implementation.

Do not enable destructive scheduled jobs without explicit owner approval.

---

# 20. MOVE PHOTOGRAPHS BETWEEN RECIPES

Implement a complete cross-recipe media movement workflow.

This functionality is mandatory.

From any photograph card or selected group, the owner must be able to choose:

„Премести в друга рецепта“

Display a searchable recipe selector.

The selector must show:

- Cover thumbnail.
- Recipe name.
- Cuisine.
- Category.
- Publication status.

Support search by Bulgarian and English titles.

After selecting a destination recipe, provide placement options:

- Добави в началото
- Добави в края
- Избери позиция

Clearly distinguish:

## Move

The photograph is removed from the source recipe association and associated with the destination recipe.

## Copy

The photograph remains associated with the original recipe and is also added to the destination.

Do not require the user to download and re-upload the photograph.

Preserve original quality.

Do not perform repeated destructive recompression.

Preserve relevant metadata according to project policy.

When copying, use shared asset references or safe deduplication where supported.

Do not introduce filesystem assumptions that conflict with the current recipe-based storage architecture.

Design a transactional or compensating workflow appropriate to the existing filesystem, Markdown and SQLite model.

If any part fails, do not leave partial movement or broken references.

Handle filename collisions safely.

Record all changes in the audit journal.

Test movement of:

- One photograph.
- Multiple photographs.
- A cover photograph.
- A step-linked photograph.
- A photograph with Bulgarian and English metadata.
- A photograph into a recipe containing a file with the same filename.

---

# 21. FULLSCREEN PHOTO PREVIEW

Clicking a photograph must open an elegant preview.

Implement:

- Fullscreen or near-fullscreen viewer.
- Previous photograph.
- Next photograph.
- Keyboard arrows.
- Escape to close.
- Zoom in.
- Zoom out.
- Fit to screen.
- Actual position indicator.

Example:

„Снимка 7 от 10“

Display contextual actions:

- Направи заглавна
- Премести
- Завърти
- Изрежи
- Замени
- Изтрий

Do not display or expose private original files to unauthorized users.

Use authorized image derivatives or protected originals according to permissions.

Preserve the current recipe context when closing the viewer.

---

# 22. COVER, HERO AND SOCIAL PHOTOGRAPH MANAGEMENT

Make image role assignment extremely intuitive.

Each photograph must have a clearly visible cover action.

Use:

„Направи заглавна снимка“

Use a star icon with an understandable label.

The selected cover photograph must be immediately recognizable.

Display distinct indicators:

- Заглавна
- Hero
- Социална снимка
- Стъпка от рецептата

Do not conflate gallery position with cover selection.

The owner must be able to independently:

- Move a photograph.
- Change its gallery position.
- Make it the cover.
- Assign it as Hero.
- Assign it as the social image.
- Associate it with a cooking step.

Changing one role must not unintentionally change another.

Maintain backwards compatibility with existing recipes.

---

# 23. RECIPE PHOTO STORY

Introduce a user-friendly visual storytelling mode.

Display photographs as a sequence.

Example:

01 — Продукти

02 — Подготовка

03 — Обработка

04 — Готвене

05 — Междинна стъпка

06 — Завършване

07 — Детайл

08 — Поднасяне

09 — Финален щрих

10 — Готово ястие

Allow the owner to optionally assign:

- Stage title.
- Bulgarian caption.
- English caption.
- Related recipe preparation step.
- Alt text.

Do not automatically rewrite existing culinary preparation instructions.

Do not require every recipe to contain exactly ten photographs.

This mode must work with existing galleries.

---

# 24. AUTOMATIC SAVE OF PHOTO ARRANGEMENT

This is mandatory.

The owner should not have to remember to press a separate technical Save button after every simple rearrangement.

Implement safe automatic persistence for photo ordering and other appropriate reversible gallery actions.

Display clear statuses:

- Записване...
- Записано
- Незапазени промени
- Грешка при записването

Use:

- Debouncing where appropriate.
- Optimistic UI with safe rollback.
- Request cancellation or sequencing where appropriate.
- Stable photo identifiers.
- Server-side validation.
- Concurrency control.
- Idempotency for retried mutations where necessary.

Never report successful saving before the server confirms the operation.

Handle network interruption gracefully.

Provide a manual Save or Retry fallback.

Preserve the difference between:

- Changes saved in the CMS.
- Changes published to the public website.

Automatic CMS saving must not silently trigger expensive production builds or public publication.

---

# 25. UNDO AND REDO

Implement or improve a reliable action history.

Support Undo and Redo for appropriate gallery actions:

- Single photograph movement.
- Group movement.
- Order restoration.
- Cover selection.
- Reversible removal.
- Other non-destructive changes.

Support keyboard shortcuts where safe:

- Ctrl/Cmd + Z
- Ctrl/Cmd + Shift + Z

Do not intercept text-editing shortcuts incorrectly.

Display visible Undo and Redo buttons.

Undo operations must reconcile with persisted server state.

Do not implement purely visual undo that leaves the backend unchanged.

For irreversible operations, clearly explain that Undo is unavailable.

---

# 26. PHOTO UPLOAD EXPERIENCE

Redesign photograph uploading.

Create a large drag-and-drop upload zone.

Support:

- Multiple file selection.
- Drag-and-drop.
- Upload from desktop.
- Upload from mobile.
- Supported ZIP imports.
- Existing project image formats.
- Upload progress.
- Per-file status.
- Batch status.
- Retry failed uploads.
- Cancellation where technically safe.
- Clear validation errors.

Show incoming image previews.

The owner must be able to arrange new photographs before finalizing their association.

Preserve the original upload order where deterministically available.

Provide optional sorting by:

- Filename.
- Natural numeric sequence.
- Upload order.
- Manual order.

Example:

01.jpg
02.jpg
03.jpg
...
10.jpg

Natural numeric sorting must not produce:

01.jpg
10.jpg
02.jpg

Detect duplicate content according to the existing media implementation.

Never silently overwrite a different photograph with the same filename.

---

# 27. REPLACING PHOTOGRAPHS

Provide an obvious action:

„Замени снимката“

Allow replacement while optionally preserving:

- Gallery position.
- Cover role.
- Hero role.
- Social role.
- Step association.
- Alt text.
- Caption.

Before replacement, display old and new photographs.

Explain which metadata will be retained.

Do not delete the previous original irreversibly.

Preserve revision or recovery information.

Test replacement followed by rearrangement, deletion, preview and publication.

---

# 28. NON-DESTRUCTIVE PHOTO EDITING

Preserve and improve existing image editing capabilities.

Provide intuitive tools for:

- Rotate left.
- Rotate right.
- Crop.
- Aspect ratio.
- Reset edits.
- Restore original.
- Focal point if supported.

Provide crop presets:

- Original.
- 1:1.
- 4:5.
- 3:2.
- 4:3.
- 16:9.
- Freeform.

Display before-and-after preview where useful.

Never overwrite the original image because of a crop or rotation.

Do not add AI-generated photographic content.

Do not alter culinary ingredients or visual facts through generative manipulation.

If the project contains an existing or planned watermark pipeline, preserve compatibility.

---

# 29. GLOBAL MEDIA LIBRARY

Redesign the media library as a dedicated professional asset management workspace.

Provide:

- Grid view.
- List view.
- Large thumbnails.
- Search.
- Filters.
- Sorting.
- Pagination or virtualization.
- Bulk selection.

Filters:

- Recipe.
- Cuisine.
- Category.
- Date uploaded.
- File type.
- Image role.
- Unassociated photographs.
- Duplicate photographs.
- Archived photographs.
- Deleted photographs.

Each photograph must display its associated recipes.

Support opening the corresponding recipe directly from the media library.

Support cross-recipe operations.

Provide useful information without overwhelming the owner with filesystem details.

Show technical metadata only in an expandable details panel.

---

# 30. GLOBAL SEARCH AND COMMAND PALETTE

Implement fast navigation across the administration system.

Provide a global search field.

Search across:

- Recipes.
- Categories.
- Cuisines.
- Administrative pages.
- Media metadata where supported.

Provide useful shortcuts.

Optional keyboard shortcut:

Ctrl/Cmd + K

Examples:

- Нова рецепта
- Намери Тирамису
- Отвори снимките на рецептата
- Отвори кошчето
- Отвори черновите
- Отвори настройките

Results must respect role permissions.

No unauthorized information must appear in search results.

---

# 31. SIMPLIFY CATEGORIES AND CUISINES

Redesign taxonomy administration.

Provide:

- Searchable categories.
- Searchable cuisines.
- Number of associated recipes.
- Cover thumbnail where supported.
- Quick edit.
- Add.
- Archive.
- Merge.
- Safe deletion.

Provide direct access to recipes associated with a category or cuisine.

Allow category and cuisine selection directly within the recipe editor.

Use searchable selectors instead of unnecessarily long dropdown menus.

Allow authorized creation without leaving the recipe editor where practical.

Never create duplicate taxonomy entries accidentally.

Preserve bilingual labels.

---

# 32. BULGARIAN LANGUAGE QUALITY

The administration panel must be primarily usable in natural Bulgarian.

Audit all visible:

- Buttons.
- Menus.
- Dialogs.
- Error messages.
- Tooltips.
- Status labels.
- Empty states.
- Form placeholders.
- Validation messages.
- Notifications.

Avoid unnecessary English technical terminology.

Examples:

Instead of:

- Asset → Снимка or медиен файл
- Commit → Запази промените
- Publish job → Публикуване на сайта
- Repository → hide from ordinary users
- Slug → Адрес на рецептата, when relevant
- Delete association → Премахни снимката от рецептата
- Reorder → Пренареди снимките

Keep a coherent terminology dictionary.

Preserve English language support where applicable.

---

# 33. USER FEEDBACK AND ERROR HANDLING

All operations must provide meaningful feedback.

Use:

- Inline validation.
- Toast notifications.
- Loading states.
- Skeleton placeholders where appropriate.
- Clear empty states.
- Action-specific progress.
- Retry controls.
- Conflict resolution.

Avoid generic messages such as:

- Error.
- Failed.
- Something went wrong.

Prefer actionable Bulgarian messages.

Examples:

„Снимката не беше качена. Размерът надвишава допустимия лимит.“

„Подредбата не беше записана поради прекъсване на връзката. Опитай отново.“

„Тази рецепта е редактирана от друга сесия. Прегледай промените, преди да запишеш.“

Do not expose stack traces, SQL errors or internal paths to ordinary users.

---

# 34. RESPONSIVE DESIGN

Test all important workflows at:

- 360 px.
- 390 px.
- 768 px.
- 1024 px.
- 1280 px.
- 1440 px.
- 1920 px.
- 2560 px.

Desktop:

- Efficient use of large screens.
- Multi-column media gallery.
- Persistent action toolbar.
- Large photograph previews.

Tablet:

- Touch-friendly controls.
- Reliable selection.
- Reliable movement.
- Comfortable dialogs.

Mobile:

- No horizontal overflow.
- Functional navigation.
- Large touch targets.
- Alternative movement controls.
- Photo deletion.
- Upload.
- Selection.
- Recipe editing.
- Preview.

Do not declare touch functionality verified solely because pointer events exist in the source code.

Test using realistic browser touch emulation and, when available, a physical device.

Report unavailable physical-device testing honestly.

---

# 35. ACCESSIBILITY

Implement accessible:

- Focus indicators.
- Keyboard navigation.
- Form labels.
- Dialog focus management.
- Screen-reader labels.
- Live announcements for gallery movement.
- Selection indicators.
- Error messages.
- Status updates.
- Color contrast.

Provide accessible alternatives to drag-and-drop.

Examples:

„Снимка 10 е преместена на позиция 1.“

„Избрани са 4 снимки.“

„Снимката е преместена в кошчето.“

Do not rely exclusively on color to indicate status.

Respect reduced-motion preferences.

Use a minimum practical touch target of approximately 44 × 44 CSS pixels where feasible.

Run automated accessibility checks and manual keyboard tests.

Do not claim full WCAG compliance without sufficient verification.

---

# 36. PERFORMANCE AND LARGE COLLECTIONS

The CMS must remain responsive as content grows.

Target testing with:

- 500 recipes.
- 1,000 recipes.
- 5,000 recipes.
- 5,000 photographs.
- 20,000 photographs.
- 50,000 photograph associations.

Use synthetic data in isolated environments.

Optimize:

- Thumbnail loading.
- Lazy loading.
- Search.
- Pagination.
- DOM size.
- Gallery updates.
- Bulk operations.
- Database queries.
- Image processing.
- Cache utilization.

Do not load all full-resolution photographs into browser memory.

Do not rebuild the complete gallery unnecessarily after every movement.

Do not introduce significant layout shifts during image loading.

Record measured performance before and after the implementation.

Do not promise unsupported performance figures.

---

# 37. SECURITY PRESERVATION

Preserve all existing security controls.

Specifically:

- Authentication.
- MFA.
- Sessions.
- CSRF protection.
- RBAC.
- Rate limits.
- Input validation.
- Upload validation.
- File type validation.
- Path traversal prevention.
- ZIP Slip prevention.
- Authorization on original image access.
- Security headers.
- Audit logging.

New endpoints for moving, copying, deleting, restoring or bulk-managing photographs must enforce authorization on the server.

Do not rely on hidden frontend buttons as authorization.

Validate source and destination recipe permissions.

Validate every submitted asset identifier.

Reject invalid, unauthorized or duplicate associations.

Prevent malicious filenames and unsafe paths.

Do not make the administration panel public by weakening its access controls.

---

# 38. DATA CONSISTENCY AND CONCURRENT EDITING

Protect against concurrent editing.

Test:

- Two browser tabs editing the same recipe.
- Simultaneous photograph movement.
- Deletion in one tab and movement in another.
- Simultaneous cover selection.
- Network interruption during autosave.
- Refresh during an operation.
- Service restart after an operation.

Use existing revision mechanisms or implement compatible concurrency protection.

Do not silently overwrite newer changes.

Show understandable conflict resolution.

Preserve stable image identities.

Never use array indexes as permanent image identifiers.

---

# 39. PUBLIC WEBSITE COMPATIBILITY

Every administrative change must remain compatible with the public recipe website.

Verify both Bulgarian and English pages.

After an authorized staging publication, confirm:

- Correct cover.
- Correct Hero photograph.
- Correct social image.
- Correct gallery order.
- Correct step images.
- Correct captions.
- Correct alt text.
- Correct responsive derivatives.
- No missing images.
- No duplicate images caused by implementation defects.
- No broken references.
- Correct category pages.
- Correct cuisine pages.
- Correct search index behavior.

Preserve SEO, structured data and existing public URLs.

Do not confuse saving administration changes with deployment of a new static release.

Provide a clear publication status.

---

# 40. BACKUP AND RECOVERY

Before migrations or potentially destructive operations:

- Create appropriate backups.
- Validate backup integrity.
- Record checksums.
- Preserve the database.
- Preserve recipe content.
- Preserve image originals.
- Preserve relevant metadata.
- Preserve release information.

Test recovery in an isolated environment.

Test:

- Recover a deleted photograph.
- Recover five deleted photographs.
- Restore previous gallery order.
- Restore a previous cover.
- Restore a photograph moved to the wrong recipe.
- Recover from failed bulk movement.
- Recover from an interrupted operation.

Production backups must not be modified or deleted without authorization.

---

# 41. MANDATORY REAL BROWSER TESTS

Use Playwright or an equivalent browser automation framework.

Do not rely exclusively on HTTP API tests.

Create an isolated test recipe with ten distinct photographs.

The photographs must have unique identifiable content and checksums.

Run the following acceptance scenario:

1. Log in using an authorized test administrator.
2. Open the recipe list.
3. Find the test recipe.
4. Open the recipe editor.
5. Open the photograph gallery.
6. Verify all ten photographs.
7. Drag photograph 10 directly by the image to position 1.
8. Verify the immediate visual order.
9. Verify successful server persistence.
10. Refresh the browser.
11. Verify the persisted order.
12. Move photograph 3 to the last position.
13. Verify correct numbering.
14. Select three photographs.
15. Move them as a group.
16. Undo the operation.
17. Redo the operation.
18. Select a different cover photograph.
19. Verify the cover indicator.
20. Open fullscreen photo preview.
21. Navigate between photographs.
22. Close fullscreen preview.
23. Delete one photograph.
24. Verify immediate visual removal.
25. Verify numbering.
26. Undo deletion.
27. Verify restoration.
28. Select three photographs.
29. Delete the selected photographs.
30. Verify the correct count.
31. Open the media trash.
32. Restore the photographs.
33. Verify recovery.
34. Create a second test recipe.
35. Move one photograph into the second recipe.
36. Verify source and destination.
37. Copy a photograph between recipes.
38. Verify both associations.
39. Upload additional photographs.
40. Verify previews and upload order.
41. Replace an existing photograph.
42. Verify gallery position preservation.
43. Rotate a photograph.
44. Crop a photograph.
45. Verify the original remains intact.
46. Log out.
47. Log in again.
48. Verify all persisted changes.
49. Restart the isolated CMS service.
50. Verify persistence after restart.
51. Preview Bulgarian recipe.
52. Preview English recipe.
53. Verify identical intended gallery ordering.
54. Publish to an isolated staging release.
55. Verify the public gallery.
56. Verify public cover and Hero.
57. Verify there are no broken references.
58. Verify all changes are present in the audit journal.
59. Verify unauthorized users cannot perform restricted operations.
60. Repeat critical photo workflows using mobile viewport and touch input.

Run the critical acceptance workflow at least three times.

Record actual outcomes.

Do not mark unexecuted tests as PASS.

---

# 42. FAILURE AND NEGATIVE TESTING

Test:

- Invalid file identifiers.
- Invalid recipe identifiers.
- Missing assets.
- Filename collisions.
- Duplicate content.
- Unauthorized cross-recipe movement.
- Invalid destination positions.
- Stale revisions.
- Network timeouts.
- Unexpected server errors.
- Interrupted upload.
- Failed image conversion.
- Insufficient storage.
- Concurrent deletion.
- Concurrent movement.
- Invalid bulk selection.
- Deletion of an active cover.
- Deletion of a shared photograph.
- Unauthorized permanent deletion.
- CSRF failures.
- Expired sessions.

Verify that failures do not cause silent data loss.

---

# 43. AUTOMATED TEST SUITE

Preserve existing automated tests.

Inspect the actual current project commands.

Run applicable commands, including:

- `bash tools/run-cms-tests.sh`
- `npm run validate`
- `npm run translations:check`
- `npm run check`
- `npm run build`

Run builds in an appropriate environment with sufficient resources.

Do not overload the production server.

Extend the automated test suite for all new functionality.

Add dedicated tests for:

- Photo movement.
- Cross-recipe movement.
- Cross-recipe copying.
- Bulk deletion.
- Trash restoration.
- Dependency-aware deletion.
- Autosave ordering.
- Concurrency.
- Cover assignment.
- Shared assets.
- Accessibility.
- Authorization.
- Responsive browser workflows.

Do not weaken existing tests to obtain green results.

Do not skip failing tests without documenting the reason.

---

# 44. MEASURABLE UX ACCEPTANCE CRITERIA

Measure the real user experience.

Target workflows:

| Task | Target |
|---|---|
| Open an existing recipe from the recipe library | One direct action |
| Open its photo gallery | One direct action |
| Move a photograph | One drag-and-drop interaction |
| Make a photograph the cover | One direct action |
| Remove an ordinary recoverable photograph | One direct action |
| Undo a reversible deletion | One direct action |
| Select multiple photographs | Direct selection |
| Delete selected photographs | One bulk action plus confirmation where required |
| Move photographs between recipes | Selection, destination and confirmation |
| Preview a photograph | One direct action |
| View save status | No additional navigation |
| Find a recipe | Search directly |
| Upload ten photographs | One batch selection or drop operation |

Targets may be adjusted for legitimate security, validation and data protection requirements.

Do not sacrifice data integrity merely to reduce click counts.

Document:

- Previous workflow.
- New workflow.
- Previous number of clicks.
- New number of clicks.
- Previous completion time.
- New completion time.
- Remaining usability limitations.

The redesigned experience must demonstrate meaningful improvement, not merely a different color scheme.

---

# 45. IMPLEMENTATION PHASES

## Phase 1 — Discovery and protection

- Inspect latest code.
- Record current branch and commit.
- Create baseline inventory.
- Inspect existing UI in a real browser.
- Record baseline UX measurements.
- Validate backup strategy.
- Identify existing reusable components.

## Phase 2 — Visual photo management

Implement first:

- Large visual photo cards.
- Direct dragging from photographs.
- Reordering.
- Automatic persistence.
- Visible delete buttons.
- Undo.
- Bulk selection.
- Bulk deletion.
- Cover assignment.
- Fullscreen preview.

This is the highest-priority phase.

## Phase 3 — Media movement and recovery

Implement:

- Cross-recipe movement.
- Cross-recipe copying.
- Dependency-aware removal.
- Media trash.
- Bulk restoration.
- Transaction safety.
- Audit logging.

## Phase 4 — Administration UI/UX redesign

Implement:

- New application shell.
- Sidebar navigation.
- Global search.
- New dashboard.
- New recipe library.
- Improved recipe editor.
- Consistent design system.
- Responsive layouts.
- Bulgarian terminology improvements.

## Phase 5 — Editorial productivity

Implement:

- Improved photo uploads.
- Visual photo story.
- Improved category and cuisine selection.
- Preview improvements.
- Contextual actions.
- Keyboard accessibility.

## Phase 6 — Verification

Execute:

- Unit tests.
- Integration tests.
- Browser tests.
- Negative tests.
- Accessibility tests.
- Performance tests.
- Data integrity checks.
- Public website regression in staging.

## Phase 7 — Final acceptance

Produce:

- Before/after screenshots.
- Before/after UX measurements.
- Test evidence.
- Security results.
- Known limitations.
- Deployment readiness report.
- Bulgarian owner guide.

Do not skip the photo management phases in favor of cosmetic redesign.

---

# 46. GIT AND RELEASE MANAGEMENT

Create a dedicated development branch.

Suggested name:

`feature/admin-cms-v5-premium-ux`

Use logical commits.

Maintain compatibility with existing migrations.

Avoid unnecessary broad changes to unrelated files.

Create a pull request containing:

- Implementation summary.
- Architectural changes.
- UI/UX improvements.
- Screenshots.
- Test results.
- Migration details.
- Data integrity results.
- Security considerations.
- Rollback instructions.
- Remaining limitations.

Do not merge to main without explicit owner approval.

Do not deploy to production without explicit owner approval.

Do not perform production database mutations without authorization.

Do not weaken existing production access restrictions.

---

# 47. DOCUMENTATION DELIVERABLES

Create:

`docs/admin/v5/00-EXECUTIVE-SUMMARY-BG.md`

`docs/admin/v5/01-UX-BASELINE-AUDIT.md`

`docs/admin/v5/02-UX-REDESIGN-SPECIFICATION.md`

`docs/admin/v5/03-DESIGN-SYSTEM.md`

`docs/admin/v5/04-VISUAL-PHOTO-MANAGEMENT.md`

`docs/admin/v5/05-CROSS-RECIPE-MEDIA-MOVEMENT.md`

`docs/admin/v5/06-DELETION-AND-TRASH.md`

`docs/admin/v5/07-AUTOSAVE-AND-CONCURRENCY.md`

`docs/admin/v5/08-ACCESSIBILITY-REPORT.md`

`docs/admin/v5/09-PERFORMANCE-REPORT.md`

`docs/admin/v5/10-SECURITY-VALIDATION.md`

`docs/admin/v5/11-DATA-INTEGRITY-REPORT.md`

`docs/admin/v5/12-BROWSER-TEST-RESULTS.md`

`docs/admin/v5/13-BEFORE-AFTER-COMPARISON.md`

`docs/admin/v5/14-OWNER-USER-GUIDE-BG.md`

`docs/admin/v5/15-DEPLOYMENT-AND-ROLLBACK.md`

`docs/admin/v5/16-FINAL-ACCEPTANCE-REPORT-BG.md`

Store browser evidence in an appropriate QA artifact directory.

Do not commit passwords, session cookies, access tokens, private originals or sensitive screenshots.

---

# 48. FINAL ACCEPTANCE REPORT

Provide the final report in Bulgarian.

Include:

1. Какво беше променено.
2. Какво беше подобрено.
3. Какво вече може да прави собственикът.
4. Как се местят снимки.
5. Как се трият снимки.
6. Как се избират множество снимки.
7. Как се възстановяват снимки.
8. Как се местят снимки между рецепти.
9. Как се променя заглавната снимка.
10. Как се качват нови снимки.
11. Как се преглеждат снимките.
12. Как работи автоматичното записване.
13. Как се публикуват промените.
14. Какви тестове са изпълнени.
15. Какви тестове не са изпълнени.
16. Какви проблеми остават.
17. Какво е готово за внедряване.
18. Какво изисква одобрение от собственика.

Use evidence-based statuses:

- PASS
- FAIL
- PARTIAL
- NOT IMPLEMENTED
- NOT VERIFIED
- BLOCKED

Distinguish clearly between:

- Implemented in source code.
- Verified by automated tests.
- Verified in a real browser.
- Verified in staging.
- Deployed to production.
- Verified by the actual owner.

Never present these as equivalent.

---

# 49. DEFINITION OF DONE

The assignment is complete only when:

- The owner can move photographs by dragging the photographs themselves.
- The owner can delete photographs through obvious visible controls.
- The owner can select and delete multiple photographs.
- Deleted photographs can be recovered according to the designed retention policy.
- The owner can move photographs between recipes.
- The owner can copy photographs between recipes.
- The owner can change covers easily.
- Photo ordering survives browser refresh.
- Photo ordering survives logout and login.
- Photo ordering survives service restart.
- Bulgarian and English versions remain consistent.
- Original photographs remain protected.
- Existing recipes remain intact.
- Existing functionality is preserved.
- The redesigned UI is significantly easier to use.
- The complete critical photo workflow has been tested in a real browser.
- Existing tests pass.
- New regression tests pass.
- No unexplained data loss exists.
- No unresolved critical or high-severity security defects remain within the verified scope.
- The implementation is documented.
- Production deployment remains subject to explicit owner approval.

A cosmetic redesign alone is NOT sufficient.

A backend implementation without a discoverable user interface is NOT sufficient.

An API test alone is NOT sufficient.

A successful compilation alone is NOT sufficient.

---

# 50. FINAL EXECUTION ORDER

START NOW.

Do not stop after producing a plan.

First inspect the repository and existing running application in an authorized isolated environment.

Preserve the existing CMS.

Prioritize photo management above all cosmetic improvements.

Implement the new visual gallery.

Implement direct movement.

Implement visible deletion.

Implement safe bulk deletion.

Implement cross-recipe movement.

Implement recovery.

Implement automatic persistence.

Then redesign the complete administration interface.

Run comprehensive tests.

Collect actual evidence.

Create the documentation.

Report all blockers and remaining limitations honestly.

Do not declare success until the implemented functionality is supported by evidence.

The final product must be an intuitive, professional, premium culinary administration studio suitable for everyday use by the owner of Bulgarian Taste Michelin.

**END OF MASTER IMPLEMENTATION PROMPT**

