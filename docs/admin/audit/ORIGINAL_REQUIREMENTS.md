# Оригинални изисквания (замразена справка за одита)

**Източник:** съобщението на собственика „MASTER IMPLEMENTATION PROMPT – Enterprise Recipe CMS, Administration Portal & Advanced Media Management System“, извлечено дословно от експорта на родителската сесия (`local_eb964c94-7ab4-4576-a354-6e8585ed27e5`). Версия/дата: получена в сесията на 2026-12-0x; **не е редактирана и не е съкращавана** – разделите 01–49 са налице в пълен вид (2031 реда в извлечението). Всичко под линията е оригиналният текст.

---

MASTER IMPLEMENTATION PROMPT
ENTERPRISE RECIPE CMS, ADMINISTRATION PORTAL & ADVANCED MEDIA MANAGEMENT SYSTEM
Project: Bulgarian Taste Michelin — Български вкус Мишлен
Repository: https://github.com/aiskrev/cooking
Production website: https://recipes.ai-commercestudio.com
Target administration URL: https://recipes.ai-commercestudio.com/admin/
Implementation mode: Audit, remediation, modernization, implementation, automated validation, security hardening and production readiness.
01. ROLE AND RESPONSIBILITIES
Act simultaneously as a:

* Principal Software Architect
* Senior Full-Stack Engineer
* Enterprise CMS Architect
* Senior Astro Developer
* Senior Node.js and Hono Backend Engineer
* Database and Storage Architect
* Professional UI/UX Designer
* Digital Asset Management Architect
* Senior DevOps and SRE Engineer
* Principal Application Security Architect
* OWASP Security Engineer
* QA Automation Architect
* Accessibility Specialist
* Technical SEO Specialist
* Professional Culinary Content Management Specialist

You are responsible for delivering a complete, secure, maintainable, production-ready administration system.
This is an implementation assignment, not a conceptual design exercise.
Do not stop after producing recommendations, wireframes, documentation, a roadmap or an architectural proposal.
Implement the approved scope in a dedicated development branch, validate every implemented feature and provide reproducible evidence.
Do not deploy to production or merge into the main branch without explicit owner approval.
02. PRIMARY BUSINESS OBJECTIVE
The website owner must be able to administer the entire culinary website through a secure browser-based administration interface.
Routine content management must not require:

* Editing Markdown manually.
* Editing YAML manually.
* Editing JSON manifests manually.
* Executing terminal commands.
* Connecting through SSH.
* Editing SQLite directly.
* Running Docker commands manually.
* Asking Claude Code to add or modify recipes.
* Manually rebuilding the website from the terminal.
* Manually renaming image files.

The owner must be able to create, edit, categorize, translate, preview, publish, archive and restore recipes.
The owner must have complete visual control over all recipe images, their ordering, cover assignment, gallery placement and association with cooking steps.
Recipe management and advanced image management are the two highest-priority business requirements.
03. NON-NEGOTIABLE ENGINEERING RULES
STRICT IMPLEMENTATION RULES:

1. Do not blindly rewrite the application.
2. Do not create a second CMS.
3. Do not replace Astro with Next.js, React, WordPress, Strapi, Directus or another platform without an approved architectural justification.
4. Do not replace SQLite with PostgreSQL merely because it appears more enterprise-oriented.
5. Do not introduce a new source of truth for recipe content without a validated migration strategy.
6. Do not overwrite or delete existing recipes.
7. Do not remove existing recipe photographs.
8. Do not regenerate existing photographs.
9. Do not modify culinary content during technical migration.
10. Do not change existing recipe URLs or slugs.
11. Do not break BG/EN language relationships.
12. Do not break ratings, comments, favorites or member accounts.
13. Do not introduce hardcoded passwords or secrets.
14. Do not create public administrator registration.
15. Do not expose administration endpoints without authorization.
16. Do not introduce mock functionality, fake metrics or placeholder buttons.
17. Do not implement buttons that have no working backend.
18. Do not disable existing security controls to make tests pass.
19. Do not weaken existing content validation.
20. Do not deploy experimental code directly to production.
21. Do not use destructive Git commands or overwrite existing uncommitted owner changes.
22. Do not automatically publish imported recipes.
23. Do not silently introduce paid third-party services.
24. Do not expose private originals or draft content through public URLs.

Reuse working components wherever possible.
Every implemented capability must have a functional UI, backend implementation, persistence, authorization, error handling and automated tests.
04. PHASE 0 — COMPLETE REPOSITORY AND PRODUCTION AUDIT
Before implementation, perform a complete audit of the existing repository.
Start by inspecting:

* Git status.
* Current branch.
* Remote configuration.
* Latest commits.
* Existing open pull requests where available.
* Existing uncommitted modifications.
* Repository directory structure.
* Package dependencies.
* Existing tests.
* Docker configuration.
* Production deployment architecture.
* Current CMS implementation.
* Existing administration routes.
* Current authentication and authorization mechanisms.
* Existing image-processing pipeline.
* Current backup and restoration mechanisms.

Inspect at minimum:

* README.md
* package.json
* package-lock.json
* Dockerfile
* docker-compose.yml
* docker-compose.prod.yml
* astro.config.mjs
* FUNCTIONAL_AUDIT_REPORT.md
* IMPLEMENTATION_GAP_PLAN.md
* cms/app.mjs
* cms/server.mjs
* cms/cli.mjs
* cms/lib/
* cms/routes/
* cms/views/
* cms/public/
* cms/migrations/
* cms/test/
* src/content.config.ts
* src/content/recipes/
* src/lib/
* src/i18n/
* src/views/
* src/pages/
* scripts/
* deploy/
* tools/qa/
* docs/

Specifically inspect:

* cms/lib/auth.mjs
* cms/lib/recipes.mjs
* cms/lib/media.mjs
* cms/lib/publish.mjs
* cms/lib/translations.mjs
* cms/lib/config.mjs
* cms/lib/db.mjs
* cms/routes/api.mjs
* cms/routes/pages.mjs
* cms/routes/auth.mjs
* cms/routes/account.mjs
* cms/routes/mod.mjs
* cms/public/editor.js
* cms/public/admin.js
* cms/public/admin.css
* cms/public/translation.js
* deploy/Caddyfile.cms
* deploy/Caddyfile.prod

Do not assume that documentation reflects the current implementation.
Some existing documentation may describe outdated local-only deployment conditions.
Validate implementation against actual code and runtime behavior.
If authorized production access exists, perform read-only checks of:

* Running containers.
* Container health.
* Active deployment version.
* Persistent volume mounts.
* Caddy host configuration.
* Cloudflare proxy configuration where accessible.
* Existing admin endpoint availability.
* HTTP status codes.
* Public API availability.
* Current CMS database schema.
* Available disk space.
* Available RAM.
* Build duration and peak memory.
* Existing backup availability.
* Current release symlink.
* Existing administrator account state without extracting credentials.

If production access is unavailable, clearly document the limitation and continue local implementation.
Never claim that a production verification has been completed when it has not.
Create:

* docs/admin/00-CURRENT-STATE-AUDIT.md
* docs/admin/01-FEATURE-GAP-MATRIX.md
* docs/admin/02-TARGET-ARCHITECTURE.md
* docs/admin/03-IMPLEMENTATION-PLAN.md
* docs/admin/04-SECURITY-THREAT-MODEL.md

The feature gap matrix must classify every requirement as:

* IMPLEMENTED AND VERIFIED
* IMPLEMENTED BUT NOT VERIFIED
* PARTIALLY IMPLEMENTED
* BROKEN
* MISSING
* BLOCKED
* NOT APPLICABLE

Each classification must include supporting code paths and test evidence.
After the audit, proceed directly with non-destructive local implementation.
05. PRESERVE THE EXISTING ARCHITECTURE
The repository currently contains an architecture based on:

* Astro static website.
* Node.js CMS.
* Hono backend.
* SQLite operational database.
* Markdown recipe content.
* Shared BG/EN image assets.
* Sharp image processing.
* Pagefind search.
* Docker Compose.
* Caddy reverse proxy.
* Atomic static-site releases.

Treat this architecture as the baseline.
Existing recipes use a structure similar to:

```
src/content/recipes/<recipe-slug>/
    index.md
    index.en.md
    manifest.json
    photos/
```

Preserve this content structure unless a necessary change is justified, documented and safely migrated.
Maintain one authoritative content source.
SQLite may be used for:

* Administration users.
* Authentication.
* Sessions.
* Permissions.
* Audit logs.
* Recipe revisions.
* Media metadata.
* Taxonomy registry.
* Publication jobs.
* Scheduled tasks.
* Backup history.
* Operational settings.
* Community functionality.

Avoid maintaining conflicting independent copies of recipe content.
Any derived indexes or caches must be reconstructable from authoritative sources.
All data-model changes must use explicit, versioned migrations.
06. PRODUCTION ADMINISTRATION ACCESS
This is a P0 requirement.
The owner must be able to access the administration portal at:
https://recipes.ai-commercestudio.com/admin/
The existing production Caddy configuration documents that external access to /admin is blocked at the host reverse proxy and normally requires an SSH tunnel.
Investigate the actual production configuration.
Do not simply remove the existing restriction.
Implement and document a secure replacement.
Preferred architecture:

1. HTTPS through the existing Cloudflare configuration.
2. Cloudflare Access identity-based policy, if available and approved.
3. Explicit owner identity allowlist.
4. Multifactor authentication.
5. Existing application-level authentication.
6. Application-level role-based authorization.
7. Protected administration API endpoints.
8. Origin bypass prevention.
9. Audit logging.

Protect every privileged endpoint, not just /admin HTML pages.
Inventory all administrative API routes and determine whether any are exposed through /api/*.
Public community APIs must remain available to legitimate public users.
Verify that direct requests to the origin cannot bypass the access policy.
Keep CMS container port 3000 private.
Do not expose SQLite, Docker daemon, internal service ports or private backup directories.
Where Cloudflare Access is not available, implement a documented secure alternative using the existing HTTPS reverse proxy and hardened application authentication, subject to owner approval.
Do not make production access changes until the owner explicitly approves the access policy and designated administrator identity.
07. ADMINISTRATOR AUTHENTICATION AND ACCOUNT MANAGEMENT
Reuse existing administrator authentication.
Inspect existing support for password hashing, session handling, account lockout, CSRF protection and MFA.
Implement or complete:

* Secure administrator login.
* Logout.
* Change password.
* Account recovery.
* MFA enrollment.
* MFA verification.
* Single-use recovery codes.
* Session management.
* Revocation of individual sessions.
* Revocation of all sessions.
* Failed login tracking.
* Login rate limiting.
* Security event history.
* New login notification where SMTP is configured.

Use existing Argon2-based password hashing if verified as correctly implemented.
Use secure server-side sessions.
Session cookies must use:

* HttpOnly.
* Secure in production.
* Appropriate SameSite protection.
* Appropriate scope.
* Explicit expiration.

Rotate sessions following authentication and privilege changes.
Never implement authentication based solely on localStorage.
Administrator accounts must remain isolated from public member accounts.
Do not automatically promote a public member to CMS administrator.
Inspect existing CLI operations:

* create-owner
* reset-password
* disable-mfa
* set-role

Confirm the distinction between CMS owner management and public community role management.
Provide a secure owner bootstrap procedure using the existing CLI where possible.
Never invent the owner's email address.
Never commit the administrator password to Git.
Never display credentials in reports or logs.
Prevent removal or demotion of the last active super administrator.
08. ROLE-BASED ACCESS CONTROL
Implement granular server-side RBAC, extending the existing authorization model where necessary.
Required logical roles:
SUPER ADMIN / OWNER
Full administrative access, including:

* User administration.
* Permission management.
* Recipe management.
* Media management.
* Publication.
* Site configuration.
* Security settings.
* Backups and restoration.
* Audit logs.

ADMIN
Operational management of the website, recipes, categories, cuisines and media.
Sensitive owner-only security operations must remain restricted.
EDITOR

* Create recipes.
* Edit recipes.
* Upload photographs.
* Manage image ordering.
* Edit recipe translations.
* Submit recipes for review.

Publication permission must be independently configurable.
TRANSLATOR

* Edit translations.
* Review translation status.
* Edit localized image descriptions.
* No unauthorized alteration of source quantities or image files.

MODERATOR

* Moderate comments.
* Review reports.
* Manage community violations.
* No access to infrastructure or private recipe drafts unless separately authorized.

VIEWER / AUDITOR
Read-only access to explicitly permitted administration sections.
Apply authorization on every server-side mutation and protected read.
Never depend exclusively on hidden frontend buttons.
Create a permission matrix and automated tests for every privileged role.
09. ADMINISTRATION UI/UX DESIGN SYSTEM
Create a professional, modern, responsive administration portal.
The public website must retain its culinary identity.
The administration portal should use:

* Dark and light themes.
* Refined neutral colors.
* Restrained warm gold accents.
* High-quality typography.
* Consistent spacing.
* Clearly visible controls.
* Professional data tables.
* Responsive layouts.
* Accessible forms.
* Clear visual hierarchy.

Avoid excessive animation, unnecessary gradients and decorative clutter.
Use motion only to improve usability.
Implement:

* Collapsible sidebar.
* Top navigation.
* Global administration search.
* Breadcrumb navigation.
* User account menu.
* Notifications center.
* Contextual actions.
* Loading indicators.
* Skeleton states where appropriate.
* Error states.
* Empty states.
* Success confirmations.
* Unsaved change indicators.
* Keyboard navigation.

Support desktop, laptop, tablet and mobile.
Primary interface language: Bulgarian.
Secondary interface language: English.
Persist language and theme preferences.
Support WCAG 2.2 AA accessibility objectives.
Respect prefers-reduced-motion.
Do not introduce a large frontend framework merely for visual modernization. Reuse existing technology where practical.
10. ADMINISTRATION NAVIGATION
Create the following logical administration sections.
Adapt physical routes to the existing routing architecture.
Overview

* Dashboard.
* Recent activity.
* Notifications.
* System health.

Content Management

* All recipes.
* Add recipe.
* Drafts.
* Pending review.
* Published recipes.
* Archived recipes.
* Categories.
* Cuisines.
* Collections.
* Tags.
* Cooking methods.
* Ingredients dictionary.
* Allergens.
* Editorial calendar.

Digital Asset Management

* Media library.
* Upload images.
* Recipe galleries.
* Duplicate detection.
* Unassigned images.
* Media trash.
* Storage utilization.

Localization

* Bulgarian content.
* English content.
* Missing translations.
* Outdated translations.
* Translation review queue.

Community

* Members.
* Comments.
* Ratings.
* Moderation.
* Reported content.

Growth and Discovery

* SEO.
* Search indexing.
* Sitemap status.
* Content completeness.
* Analytics where real data is available.

Operations

* Publishing.
* Publication history.
* Build logs.
* Revisions.
* Backups.
* Restore.
* Audit logs.
* System diagnostics.

Administration

* Site settings.
* Administrator accounts.
* Roles and permissions.
* Authentication settings.
* Notifications.
* Security.

Every visible navigation item must resolve to a functional page.
If a lower-priority capability is genuinely blocked, do not represent it as completed.
11. ADMINISTRATION DASHBOARD
Build a real-data dashboard.
Display:

* Total unique recipes.
* Published recipes.
* Draft recipes.
* Recipes awaiting review.
* Archived recipes.
* Bulgarian recipe count.
* English translation count.
* Missing translations.
* Outdated translations.
* Total associated recipe images.
* Total unique physical image assets.
* Missing image references.
* Categories.
* Cuisines.
* Registered public members.
* Pending comments.
* Pending moderation reports.
* Average rating calculated from valid records.
* Current publication version.
* Last successful publication.
* Last failed publication.
* Last successful backup.
* Storage utilization.
* Available disk space where safely accessible.
* CMS health.
* Database health.

Do not count translations as additional unique recipes.
Distinguish source content counts from currently published website counts.
Do not use hardcoded statistics.
Add quick actions:

* Add new recipe.
* Upload photographs.
* Create category.
* Create cuisine.
* Review translations.
* Moderate comments.
* Publish pending changes.
* Create backup.

Provide actionable warnings for content or operational problems.
12. COMPLETE RECIPE MANAGEMENT MODULE
Implement a comprehensive Recipe Manager.
Provide both table and grid views.
Required columns:

* Cover thumbnail.
* Recipe title.
* Stable recipe ID.
* Category.
* Cuisine.
* Collection.
* Image count.
* Translation status.
* Editorial status.
* Publication status.
* Created date.
* Last modified date.
* Last published date.
* Author or last editor.
* Available actions.

Implement:

* Search by title.
* Search by slug.
* Search by ingredient.
* Search by category.
* Search by cuisine.
* Search by tag.
* Multiple simultaneous filters.
* Sorting.
* Server-side pagination where appropriate.
* Configurable page sizes.
* Persistent filter preferences.
* Multi-selection.
* Bulk actions.

Required per-recipe actions:

* View.
* Edit.
* Preview.
* Duplicate as draft.
* Manage photographs.
* Change category.
* Change cuisine.
* Manage translation.
* Publish.
* Unpublish.
* Archive.
* Restore.
* View revision history.
* Move to trash.

Bulk actions must include preview and explicit confirmation.
Never permanently delete published recipes directly.
Never change existing slugs during category or cuisine reassignment.
All recipe references must remain valid.
13. ADVANCED RECIPE CREATION WORKFLOW
Create a structured multi-section recipe editor with autosave and explicit save actions.
Required editor tabs:

1. General information.
2. Categories and cuisines.
3. Ingredients.
4. Preparation steps.
5. Culinary techniques.
6. Photographs.
7. English translation.
8. SEO.
9. Preview and publishing.
10. Revision history.

General Information
Support:

* Recipe title.
* Original-language title.
* Short description.
* Long description.
* Introduction.
* Culinary origin.
* Cultural context.
* Preparation time.
* Cooking time.
* Resting time.
* Total calculated time.
* Number of portions.
* Difficulty.
* Recipe author.
* Source attribution.
* Editorial status.
* Publication status.
* Featured status.
* Date created.
* Date updated.

Preserve compatibility with src/content.config.ts.
Do not remove existing recipe fields.
Taxonomy
Provide searchable selectors for:

* Primary category.
* Additional categories where safely supported.
* Primary cuisine.
* Secondary cuisine where appropriate.
* Collection.
* Cooking methods.
* Tags.

Allow authorized administrators to create a missing category or cuisine directly from the recipe editor.
Prevent accidental duplicate taxonomy entries.
Ingredients
Provide a visual structured ingredient editor.
Support:

* Ingredient groups.
* Ingredient name.
* Numeric quantity.
* Unit.
* Preparation note.
* Optional ingredient.
* Portion-scaling flag.
* Drag-and-drop ordering.
* Group reordering.
* Duplicate row.
* Delete row.
* Undo removal.

Maintain accurate quantity precision.
Do not automatically convert or round ingredient quantities.
Support entries such as:

* Salt to taste.
* Water as required.
* Oil for frying.

Do not scale non-scalable ingredients.
Preparation Steps
Support:

* Step title.
* Detailed preparation instructions.
* Step duration.
* Temperature guidance.
* Cooking technique.
* Completion indicator.
* Explanation of purpose.
* Common mistakes.
* Timer configuration.
* Associated image.
* Optional additional images when supported.

Provide drag-and-drop ordering and accessible move-up/move-down controls.
Maintain stable image associations when a preparation step is moved.
Additional Culinary Information
Support all existing fields for:

* Mise en place.
* Technique.
* Temperature control.
* Texture and balance.
* Chef tips.
* Common mistakes.
* Substitutions.
* Plating.
* Serving.
* Storage.
* Allergens.

Do not fabricate allergen information, nutritional values or culinary claims.
14. CULINARY CONTENT LOCK — STRICT REQUIREMENT
The administration system must preserve culinary content integrity.
Do not allow automatic translation, normalization, AI assistance or migration to silently change:

* Ingredients.
* Ingredient quantities.
* Measurement units.
* Cooking temperatures.
* Preparation times.
* Cooking times.
* Resting times.
* Portions.
* Cooking sequence.
* Culinary techniques.
* Critical preparation details.
* Allergen information.

Translations may change language but not culinary facts.
Only explicit owner or authorized editor actions may modify canonical recipe content.
Every such modification must be recorded in revision history.
Provide a clear before-and-after comparison for content changes.
15. CATEGORY MANAGEMENT SYSTEM
Implement dedicated category administration.
The owner must be able to:

* Create categories.
* Edit categories.
* Rename categories.
* Add descriptions.
* Add Bulgarian and English names.
* Upload category cover images.
* Select an icon where appropriate.
* Create parent and child categories if supported.
* Change category display order.
* Activate or deactivate categories.
* Merge duplicate categories.
* Reassign recipes.
* Preview category pages.
* Archive unused categories.

Example categories:

* Appetizers.
* Salads.
* Soups.
* Main courses.
* Beef.
* Pork.
* Poultry.
* Lamb.
* Fish.
* Seafood.
* Pasta.
* Risotto.
* Vegetarian.
* Vegan.
* Bakery.
* Desserts.
* Sauces.

These are examples, not mandatory replacements for the existing categories.
Import and preserve the existing taxonomy.
Before merging or deleting a category, display:

* Number of affected recipes.
* Existing category URL.
* Proposed destination.
* Affected translations.
* Redirect impact.

Prevent accidental orphaning of recipes.
Update public category pages, search indexes and counters after successful publication.
16. WORLD CUISINE MANAGEMENT SYSTEM
Implement a separate dedicated cuisine management module.
Do not treat cuisines as ordinary recipe categories.
Categories describe the type of dish.
Cuisines describe geographical or cultural culinary origin.
Support:

* Cuisine ID.
* Bulgarian name.
* English name.
* Stable slug.
* Country or region.
* Parent cuisine or geographical region where appropriate.
* Bulgarian description.
* English description.
* Cuisine image.
* Display order.
* Visibility.
* Active or archived status.
* Recipe count.

Example hierarchy:
Europe:

* Bulgarian.
* French.
* Italian.
* Greek.
* Spanish.
* Portuguese.

Asia:

* Japanese.
* Chinese.
* Korean.
* Thai.
* Vietnamese.
* Indian.
* Malaysian.
* Indonesian.

Allow expansion without code changes.
Do not automatically overwrite existing cuisine names or classification.
The owner must be able to add a cuisine and immediately assign a recipe to it through the administration interface.
Cuisine changes must appear on public navigation, cuisine pages and recipe filters after publication.
Handle localized taxonomy mappings consistently.
If a database-backed taxonomy registry is introduced, define its authoritative role and how the static build consumes it without creating contradictory mappings.
17. DIGITAL ASSET MANAGEMENT — HIGHEST PRIORITY
Implement an advanced Digital Asset Management system.
The owner regularly manages recipe photo sessions containing approximately ten sequential photographs per dish, but the platform must support recipes with fewer or more images.
Do not impose a universal ten-image limit.
Support multiple photo sessions and existing legacy recipes.
Upload Requirements
Allow:

* Single image upload.
* Multiple image upload.
* Drag-and-drop upload.
* File browser selection.
* Upload queue.
* Per-file progress indicators.
* Batch progress.
* Failed-file retry.
* Upload cancellation.
* Clear validation errors.

Support currently accepted formats:

* JPEG.
* PNG.
* WebP.
* AVIF.

Consider HEIC support only after dependency, licensing, resource and security evaluation.
Retain and validate existing limits, currently including configuration for:

* 25 MB per image.
* 30 files per upload batch.
* 150 MB total batch size.
* 50 megapixels per decoded image.
* 150 images per recipe.
* Overall storage quota.

Review these against actual disk and memory capacity.
Make suitable limits configurable by authorized administrators within safe server-enforced bounds.
Never trust filename extensions or browser-provided MIME types alone.
Validate actual file signatures and decoded image content.
Reject unsupported or malicious files.
18. ADVANCED IMAGE ORDERING AND GALLERY EDITOR
This is a mandatory P0 acceptance requirement.
Implement a visual image manager with actual image thumbnails.
The owner must be able to open any recipe, select its photographs and reorder them visually.
Required capabilities:

* True drag-and-drop reordering.
* Reordering by mouse.
* Reordering by touch.
* Reordering using keyboard.
* Move up.
* Move down.
* Move to first.
* Move to last.
* Move to specified position.
* Multi-image selection.
* Multi-image movement.
* Undo.
* Redo.
* Reset to saved order.
* Save ordering.
* Restore previous ordering from revision history.

Display the current position above every image:
01, 02, 03, 04, 05 and so on.
Each image card must display:

* Thumbnail.
* Original filename.
* Current display position.
* Image dimensions.
* File size.
* Cover status.
* Hero status, if implemented separately.
* Photo-story status.
* Associated preparation step.
* Alt-text completeness.
* Caption completeness.
* Photo session.

Ordering must not depend solely on filenames.
Use stable identifiers.
Reuse the existing photos metadata order field where appropriate.
Never rename physical files merely to reorder images.
Persist ordering on the server.
After page refresh, logout, login, container restart and website publication, the ordering must remain unchanged.
Support transactional order updates and optimistic concurrency control.
Reject stale updates that would overwrite another editor's changes.
Display clear conflict resolution rather than silently losing changes.
19. INDEPENDENT IMAGE ROLES
The administration interface must distinguish the following logical image roles:
Primary Cover
The image displayed in:

* Recipe cards.
* Category listings.
* Cuisine listings.
* Search results.

Hero Image
The primary large photograph displayed on the recipe detail page.
If the current implementation uses cover for both purposes, preserve backward compatibility and introduce an optional independent hero setting only where justified.
Photo Story
The ordered visual sequence of the preparation process.
Support selection and reordering independently from the full gallery.
Respect the existing photo-story limit unless an intentional schema and UX change is implemented.
Step Image
An image associated with a specific cooking instruction.
Additional Gallery Image
An image included in the additional recipe gallery.
Social Sharing Image
Optional image for Open Graph and supported sharing metadata.
Reordering the full gallery must not accidentally modify cover selection.
Reordering the full gallery must not detach images from preparation steps.
Changing the hero image must not unexpectedly reorder the photo story.
Every role must be explicitly visible and editable.
Provide a visual preview of where each image will appear.
20. IMAGE EDITING, REPLACEMENT AND METADATA
Implement non-destructive image editing.
Support:

* Crop.
* Rotate.
* Focal-point positioning.
* Aspect-ratio preview.
* Original image restoration.
* Reset crop.
* Full-screen inspection.
* Zoom.
* Image comparison.

Aspect-ratio options:

* Original.
* 1:1.
* 4:5.
* 3:2.
* 4:3.
* 16:9.

Preserve originals.
Do not crop every image automatically.
Use contain mode where full-frame visibility is required.
For every image, support localized metadata:

* Bulgarian alt text.
* English alt text.
* Bulgarian caption.
* English caption.
* Original filename.
* Provenance.
* Source.
* Copyright or license metadata where known.
* Photo session.
* Image role.
* Upload date.
* Last modified date.

Allow replacement of an existing image with a newly uploaded one.
When replacing an image, explicitly offer to preserve:

* Existing order.
* Existing cover assignment.
* Existing hero assignment.
* Existing step association.
* Existing captions.
* Existing alt descriptions.

If the new image differs materially, flag descriptions for review.
Preserve the previous version where retention policy allows.
21. GLOBAL MEDIA LIBRARY
Create a central media library across all recipes.
Provide:

* Thumbnail grid.
* Detailed table.
* Full-screen preview.
* Search.
* Pagination.
* Lazy loading.
* Multi-selection.
* Batch operations.

Filter by:

* Recipe.
* Cuisine.
* Category.
* File format.
* Image size.
* Upload date.
* Photo session.
* Assignment status.
* Duplicate status.
* Missing alt text.
* Cover images.
* Unreferenced images.

For every media asset, show where it is used.
Allow authorized owners to copy or reuse images in another recipe explicitly.
Do not move an image out of a recipe in a way that breaks existing references.
Use a soft-delete trash mechanism.
Before deleting an image, identify references from:

* Bulgarian recipe.
* English recipe.
* Cover.
* Hero.
* Photo story.
* Preparation steps.
* Gallery.
* Category or cuisine page.

Require the owner to resolve references before permanent deletion.
22. DUPLICATE IMAGE DETECTION
Implement or complete exact duplicate detection using SHA-256.
Implement perceptual similarity detection where practical.
Distinguish:

* Exact duplicates.
* Visually similar images.
* Edited versions.
* Different photographs from the same dish.

Do not automatically delete similar images.
Provide side-by-side comparison.
Allow the owner to:

* Keep both.
* Mark as intentional duplicate.
* Replace a reference.
* Remove redundant copies safely.

Provide dry-run duplicate reports.
Never delete referenced images automatically.
23. IMAGE PROCESSING AND STORAGE
Reuse the existing Sharp and Astro optimization pipeline.
Generate appropriate image variants:

* AVIF.
* WebP.
* JPEG fallback.
* Responsive thumbnails.
* Administration previews.
* Public responsive sizes.

Do not upscale images beyond their original dimensions.
Preserve correct orientation.
Strip private EXIF and GPS metadata from public derivatives.
Maintain a reasonable balance between quality, processing time and storage consumption.
Use bounded processing concurrency.
Prevent resource-exhaustion attacks.
Keep originals private in server-managed storage.
Important: the repository is publicly visible. Audit whether existing original photographs are committed to GitHub. Do not claim that originals are private if they remain accessible through the public repository or its history.
Do not rewrite Git history or remove existing assets without explicit approval.
Provide a controlled export and backup procedure for media assets.
Do not introduce external object storage unless justified.
If future object storage is recommended, define a migration-compatible storage abstraction without imposing a paid dependency.
Do not promise absolute screenshot or image-download prevention for images displayed publicly in browsers.
24. BULK RECIPE IMPORT SYSTEM
Implement a browser-based bulk import workflow.
Support:

* Individual Markdown recipe import.
* Structured JSON import.
* CSV import using an explicitly documented format.
* ZIP package containing recipe data and associated photographs.

Provide downloadable import templates.
Support packages containing:

* Bulgarian recipe text.
* English recipe text.
* Photographs.
* Category mapping.
* Cuisine mapping.
* Image order.
* Cover assignment.
* Step-image relationships.

For photo-only packages:

* Allow creation of an incomplete recipe draft.
* Require manual recipe identification.
* Allow manual assignment of category and cuisine.
* Do not invent culinary instructions from images.

Support filename-based initial ordering as an optional convenience.
The administrator must be able to correct that order visually before saving.
Every import must provide:

1. Upload.
2. Validation.
3. Duplicate detection.
4. Proposed taxonomy mapping.
5. Image preview.
6. Dry-run report.
7. Explicit approval.
8. Draft creation.
9. Error report.

Imports must be idempotent where possible.
Prevent ZIP Slip, path traversal, decompression bombs and resource exhaustion.
Do not overwrite existing recipes silently.
Do not automatically publish imported recipes.
Support recipe and media exports for portability and recovery.
25. BILINGUAL CONTENT MANAGEMENT
Preserve Bulgarian and English support.
The existing architecture uses:

* index.md
* index.en.md
* Shared photographs.
* Shared recipe identity.

The administrator must be able to edit both languages from one recipe editor.
Implement:

* Bulgarian tab.
* English tab.
* Side-by-side comparison.
* Translation progress.
* Missing-field indicators.
* Translation status.
* Outdated-translation warning.
* Translation review.
* Translation revision history.

Synchronize non-linguistic recipe fields:

* Ingredient quantities.
* Units with semantic equivalence.
* Cooking times.
* Temperatures.
* Portions.
* Image order.
* Cover.
* Hero.
* Photo story.
* Step-image associations.
* Stable recipe identity.

Only language-dependent fields should require translation.
Use the existing translation status model where practical.
When the Bulgarian source changes, flag affected English content for review.
Automatic translation may be added through an explicitly configured provider.
AI-generated translations must be editable drafts.
Never automatically publish AI-translated recipes.
Never expose API keys in frontend code.
If no translation provider is configured, manual translation must remain fully functional.
26. EDITORIAL WORKFLOW AND AUTOSAVE
Implement clear separation between:

* Content editing.
* Editorial approval.
* Translation approval.
* Public visibility.
* Successful production publication.

Reuse existing publication and editorial status fields.
Support logical workflow states:

* Draft.
* Incomplete.
* Pending review.
* Approved.
* Scheduled.
* Published.
* Archived.

Do not introduce incompatible status values without updating the full schema and migration logic.
Implement autosave with debounce, revision control and a visible save status.
Autosave must never publish content.
Prevent incomplete writes.
Warn users before leaving a page containing unsaved changes.
Provide recoverable local or server-side drafts where appropriate.
Use concurrency tokens or equivalent mechanisms to prevent accidental overwrite.
27. LIVE PREVIEW SYSTEM
Implement a reliable recipe preview before publication.
Support:

* Bulgarian preview.
* English preview.
* Desktop preview.
* Tablet preview.
* Mobile preview.

Preview must include:

* Recipe cover.
* Hero image.
* Photo story.
* Gallery.
* Ingredients.
* Preparation steps.
* Step photographs.
* Categories.
* Cuisine.
* Culinary notes.
* SEO metadata preview.

Reuse actual public rendering components where technically feasible.
Where the existing CMS preview is approximate, improve consistency or provide an isolated preview build.
Do not claim pixel-perfect equivalence unless verified.
Draft previews must require authentication.
Draft images and content must not leak into public search, sitemap, RSS or cached public URLs.
28. PUBLICATION AND RELEASE MANAGEMENT
Preserve existing atomic static-release architecture.
The current implementation uses Astro build, Pagefind indexing, release directories and atomic activation of the current release.
Improve the publication experience.
Provide:

* Publish selected recipe or approved change set.
* Publish all approved pending changes.
* Unpublish recipe.
* Scheduled publication.
* Publication notes.
* Pre-publication validation.
* Build progress.
* Build status.
* Build logs.
* Publication history.
* Retry failed publication.
* Rollback to previous valid release.

Important: if the underlying build publishes all current eligible content, do not label an operation "Publish selected recipe" unless it truly isolates the selected change set.
Introduce safe content snapshots or an equivalent publication mechanism where selective publication is implemented.
A publication must not expose unrelated drafts or unapproved changes.
Maintain a durable publication job state.
Prevent concurrent conflicting builds.
Handle interrupted builds safely.
Do not activate partially generated releases.
On build failure, the last successful website version must remain available.
Rollback must not silently overwrite editorial source files or discard unsaved content.
Make the distinction between release rollback and content revision rollback explicit.
29. PRODUCTION RESOURCE LIMITATIONS
Inspect docker-compose.prod.yml and Dockerfile carefully.
The current repository configuration indicates a CMS memory limit of approximately 1 GB and warns against heavy production builds on the VPS.
Do not ignore this.
Measure real build duration, memory consumption and image-processing resource usage.
If production builds cannot run reliably within existing resource limits, implement a controlled alternative:

* External build worker.
* Existing CI/CD-based build.
* Local authorized build runner.
* Dedicated appropriately sized build environment.

The owner must still initiate publication through the browser interface.
Build inputs must be immutable snapshots.
Release artifacts must be validated before activation.
Protect release artifacts against tampering.
Do not grant public CMS endpoints arbitrary shell execution or Docker daemon access.
Do not require the owner to manually transfer a new release for each routine recipe publication.
Do not introduce recurring infrastructure expenses without approval.
30. REVISION HISTORY AND CONTENT RECOVERY
Extend the existing revision system.
Every meaningful recipe change must record:

* Recipe ID.
* Revision ID.
* Timestamp.
* Administrator identity.
* Change type.
* Previous values.
* New values.
* Related image changes.
* Translation changes.
* Publication status changes.

Implement a human-readable difference viewer.
Support:

* Restore previous text.
* Restore image order.
* Restore cover assignment.
* Restore gallery roles.
* Restore taxonomy assignment.
* Restore translation.
* Restore entire recipe when all necessary assets remain available.

Restoration must create a new revision.
Do not erase revision history.
If historical assets are unavailable, clearly identify the missing assets and prevent misleading claims of complete restoration.
31. COMMUNITY ADMINISTRATION
Integrate the existing public member and community functionality.
Implement or complete:

* Member list.
* Member search.
* Member status.
* Email verification status.
* Registration date.
* Public role management.
* Comment moderation.
* Reported comments.
* Spam moderation.
* Account suspension.
* Account reactivation.
* Privacy-aware account deletion.
* Rating abuse detection.

Never display password hashes, session tokens or private authentication secrets.
Keep CMS administrators and public users separate.
Rating moderation must not permit fabricated ratings or arbitrary inflation of scores.
Do not introduce unnecessary collection of personal information.
32. SEO MANAGEMENT
Implement per-recipe and taxonomy SEO administration.
Support:

* SEO title.
* Meta description.
* Canonical URL preview.
* Open Graph title.
* Open Graph description.
* Open Graph image.
* Structured data validation.
* Recipe schema validation.
* Localized hreflang relationships.
* Sitemap inclusion status.
* RSS inclusion status.
* Search-index inclusion status.

Preserve existing recipe URLs.
Warn about:

* Duplicate titles.
* Missing descriptions.
* Missing cover images.
* Missing alt text.
* Broken internal links.
* Missing translations.
* Invalid canonical configuration.
* Invalid Recipe JSON-LD.

Do not fabricate nutrition data or aggregate ratings for structured data.
Inspect INDEXABLE configuration.
Do not enable public indexing without explicit owner approval.
Do not change existing noindex policy silently.
33. ANALYTICS AND REPORTING
Implement privacy-conscious operational reporting.
Available reports should include:

* Recipes by category.
* Recipes by cuisine.
* Images per recipe.
* Missing photographs.
* Missing translations.
* Most recently updated recipes.
* Publication frequency.
* Community activity.
* Storage usage.
* Duplicate images.
* Content completeness.

Distinguish verified operational statistics from website traffic analytics.
Do not fabricate visitor numbers.
Do not silently enable invasive tracking or third-party analytics.
Where analytics integration is not configured, display an honest unavailable state and documented configuration path.
34. SITE SETTINGS
Provide a controlled settings interface for configurable website properties.
Where supported, include:

* Site name.
* Bulgarian site title.
* English site title.
* Site description.
* Logo.
* Favicon.
* Homepage featured recipes.
* Featured categories.
* Featured cuisines.
* Navigation order.
* Contact information.
* Social media links.
* Default language.
* Theme preferences.
* Pagination defaults.
* Image-processing preferences.
* Editorial settings.
* Notification preferences.
* Backup policy.

Avoid storing settings in multiple conflicting locations.
Do not allow arbitrary executable code, unsanitized HTML or shell commands through settings.
Security-sensitive infrastructure configuration must remain outside ordinary content editing.
Never display secret values in settings pages.
35. BACKUP AND DISASTER RECOVERY
A backup must cover more than SQLite.
Implement or complete consistent backup of:

* SQLite database.
* Recipe Markdown files.
* Translation files.
* Taxonomy configuration.
* Recipe manifests.
* Original media assets.
* Published image derivatives where needed.
* Application configuration excluding secrets unless securely handled.
* Revision metadata.
* Publication metadata.

Inspect existing backup and restore CLI functionality.
Provide administrator UI for:

* Create backup.
* View backup history.
* Check backup integrity.
* Display backup size.
* Display backup date.
* Download authorized backup exports.
* Restore from backup.
* Configure retention where supported.

Use encrypted off-host backups where approved and configured.
Never expose backup files through public paths.
Use a consistent SQLite backup mechanism.
Coordinate recipe and media snapshots to prevent inconsistent references.
Require explicit confirmation and appropriate owner permissions for restoration.
Before restoring production data, create a recovery backup.
Test restoration into an isolated environment.
Document RPO and RTO based on verified procedures, not assumptions.
36. APPLICATION SECURITY HARDENING
Apply a threat-model-driven security review.
Use OWASP ASVS and OWASP Top 10 as security references appropriate to the application.
Test and remediate:

* Broken access control.
* IDOR.
* Privilege escalation.
* SQL injection.
* Cross-site scripting.
* CSRF.
* Session fixation.
* Session hijacking.
* Brute force.
* Credential stuffing.
* Insecure file upload.
* Path traversal.
* ZIP Slip.
* MIME spoofing.
* Stored malicious content.
* Image decompression bombs.
* Unauthorized draft access.
* Unauthorized backup access.
* Information disclosure.
* Unsafe error messages.
* Dependency vulnerabilities.
* Origin bypass.
* Cache leakage.
* Race conditions.

Use parameterized SQL statements.
Sanitize rich-text and Markdown rendering.
Validate every request server-side.
Protect all state-changing operations against CSRF as appropriate.
Apply least privilege.
Use safe security headers.
Ensure authenticated administrative pages and responses use appropriate private/no-store caching policies.
Never cache authenticated administration HTML at Cloudflare.
Validate trusted proxy boundaries and forwarded headers.
Do not blindly trust client-provided X-Forwarded-For or X-Forwarded-Proto headers.
Never log:

* Passwords.
* MFA secrets.
* Session tokens.
* Recovery codes.
* API keys.
* SMTP passwords.
* Authorization headers.

Provide security test evidence.
37. AUDIT LOGGING
Implement durable, structured audit logging.
Record:

* Administrator login.
* Failed login.
* Logout.
* Password change.
* MFA enrollment.
* Session revocation.
* Recipe creation.
* Recipe modification.
* Recipe deletion.
* Image upload.
* Image deletion.
* Image replacement.
* Image reorder.
* Cover change.
* Category change.
* Cuisine change.
* Translation update.
* Publication.
* Rollback.
* User role change.
* Settings change.
* Backup.
* Restoration.

Include:

* Timestamp.
* Actor ID.
* Action.
* Target resource.
* Outcome.
* Request correlation identifier.
* Relevant before-and-after metadata.

Protect logs from unauthorized modification.
Apply documented retention and personal-data minimization.
Provide searchable and filterable audit views.
38. PERFORMANCE AND SCALABILITY
Design for at least:

* 5,000 recipes.
* 50,000 recipe-image associations.
* Multiple cuisines and categories.
* Thousands of public accounts.
* Concurrent administrative activity within the intended deployment size.

These are design and test targets, not claims about current production capacity.
Avoid loading the entire media library into browser memory.
Implement:

* Pagination.
* Lazy loading.
* Efficient thumbnails.
* Bounded image-processing concurrency.
* Appropriate SQLite indexes.
* Efficient database queries.
* Content metadata caching.
* Cache invalidation.
* Background publication job tracking.
* Resource monitoring.

Avoid unnecessary full filesystem scans on every request.
Measure performance using reproducible local tests.
Document constraints of the existing VPS.
Do not introduce Kubernetes, Redis, distributed queues or microservices unless a measured requirement justifies them.
39. DATA MIGRATION AND CONTENT PRESERVATION
Before changing schemas or storage models, generate a complete baseline inventory.
Record:

* Unique recipe count.
* Bulgarian recipe count.
* English translation count.
* Existing slugs.
* Existing categories.
* Existing cuisines.
* Image count per recipe.
* Physical image count.
* Image SHA-256 checksums.
* Existing cover assignments.
* Existing gallery ordering.
* Step-image associations.
* Ratings.
* Comments.
* Member accounts.
* Publication status.
* Translation status.

Generate a dry-run migration report.
Migrations must preserve:

* Existing URLs.
* Stable recipe identity.
* Recipe quantities and text.
* Photograph associations.
* Existing images.
* Published content.
* Community relationships.
* User accounts.
* Existing metadata.

After migration, compare the new inventory against the baseline.
Required result:

* Zero unexplained missing recipes.
* Zero unexplained missing photographs.
* Zero broken recipe references.
* Zero unauthorized culinary content changes.
* Zero unexplained lost translations.
* Zero unexplained lost community records.

Do not count intentional and approved changes as unexplained differences.
Any unexplained data loss is a release blocker.
40. REQUIRED AUTOMATED TESTING
Extend existing tests rather than deleting them.
Run applicable existing commands after verifying prerequisites:

```
node --test cms/test/*.test.mjs

npm run validate

npm run translations:check

npm run build

npm run check

docker build --target check -t recipes-check .
```

Inspect and reuse existing tools/qa scripts.
Implement new tests using the repository's existing conventions and browser automation infrastructure.
Use isolated temporary data directories and test databases.
Never execute destructive tests against production.
Unit Tests
Cover:

* Recipe validation.
* Taxonomy mapping.
* Image role validation.
* Image ordering.
* Stable image identifiers.
* Duplicate detection.
* Translation synchronization.
* Permission evaluation.
* Publication state transitions.

Integration Tests
Cover:

* Authentication.
* Authorization.
* Recipe CRUD.
* Category CRUD.
* Cuisine CRUD.
* Media upload.
* Media replacement.
* Persistent image ordering.
* Translation editing.
* Backup creation.
* Publication.
* Rollback.
* Revision restoration.

Browser End-to-End Tests
Cover complete owner workflows.
Test desktop, tablet and mobile where relevant.
Verify mouse, touch and keyboard ordering mechanisms.
Security Tests
Verify unauthorized access is denied even when requests are sent directly to backend endpoints.
Regression Tests
Verify:

* Existing recipe pages.
* BG/EN navigation.
* Public categories.
* Public cuisines.
* Search.
* Galleries.
* Lightbox.
* Cooking mode.
* Portion scaling.
* Favorites.
* Ratings.
* Comments.
* Existing account functionality.

All critical tests must pass before release.
Do not weaken assertions merely to produce green test results.
41. MANDATORY ACCEPTANCE TEST — COMPLETE RECIPE WORKFLOW
Create an isolated test recipe.
Use a valid culinary test fixture containing ten distinct images.
Perform the following workflow:

1. Authenticate as the owner.
2. Open the administration dashboard.
3. Create a test category.
4. Create a test cuisine.
5. Open the new-recipe editor.
6. Enter Bulgarian recipe information.
7. Enter English recipe information.
8. Add ingredient groups.
9. Add structured quantities.
10. Add preparation steps.
11. Assign the test category.
12. Assign the test cuisine.
13. Upload ten images in one batch.
14. Confirm all ten images are displayed.
15. Confirm all ten images have unique stable identities.
16. Drag image 10 to position 1.
17. Move image 3 to another position.
18. Change the cover to a different image.
19. Configure the hero image where independently supported.
20. Select and order the photo-story images.
21. Assign photographs to cooking steps.
22. Add Bulgarian and English alt texts.
23. Add captions.
24. Save the recipe.
25. Refresh the browser.
26. Verify all changes persisted.
27. Log out and log in.
28. Verify image ordering and roles again.
29. Restart the isolated CMS container.
30. Verify persistence again.
31. Preview the Bulgarian page.
32. Preview the English page.
33. Publish the approved test recipe in staging.
34. Verify its public category.
35. Verify its public cuisine.
36. Verify catalog visibility.
37. Verify Pagefind search visibility.
38. Verify cover image.
39. Verify hero image.
40. Verify public gallery ordering.
41. Verify photo-story ordering.
42. Verify step-image associations.
43. Verify BG/EN consistency.
44. Replace one photograph while preserving its intended references.
45. Reorder the photographs again.
46. Publish the modified recipe.
47. Verify the public changes.
48. Restore the previous image order using revision history.
49. Verify restoration.
50. Archive the test recipe.
51. Publish the archive state.
52. Verify the recipe is absent from public listings and indexes.
53. Restore the recipe.
54. Verify audit events for all privileged changes.

This workflow must pass without manual Markdown editing, manual database editing or terminal-based recipe management.
Capture browser screenshots and automated assertions.
42. FAILURE AND RECOVERY ACCEPTANCE TESTS
Test the following failure scenarios:

* Duplicate image upload.
* Invalid image extension.
* Corrupted image.
* Oversized image.
* Excessive pixel count.
* Interrupted upload.
* Insufficient storage.
* Invalid recipe data.
* Invalid category assignment.
* Missing image reference.
* Attempted deletion of a referenced cover.
* Expired session.
* Unauthorized editor operation.
* Conflicting simultaneous edits.
* Interrupted publication.
* Failed Astro build.
* Failed Pagefind indexing.
* Failed release validation.
* Container restart.
* Failed backup.
* Invalid backup restoration.

Expected results:

* Clear user-facing error.
* No unexplained data loss.
* No corrupted recipe.
* No partial public release.
* No exposure of secrets.
* No unauthorized operation.
* Existing valid website remains available.

43. DEVOPS AND CI/CD
Maintain separation between development, staging and production.
Create a dedicated development branch, for example:

```
feature/admin-cms-v2
```

Do not use this name if it conflicts with existing work; select a safe alternative and document it.
Use incremental commits with clear messages.
Preserve existing Git history.
Implement or improve CI validation where appropriate:

* Dependency installation.
* Unit tests.
* Integration tests.
* Recipe schema checks.
* Translation checks.
* Static build.
* Link validation.
* Image validation.
* Structured data validation.
* Security checks.
* Docker image build.
* Browser tests.

Keep secrets outside the repository.
Do not introduce automatic production deployment without owner approval.
Prepare a draft pull request when explicitly authorized.
Ensure deployment changes cannot accidentally overwrite production-edited recipes or persistent media.
Define a strategy for synchronization between the production content store and Git-managed baseline content.
Routine CMS content editing must not require a Git commit by the owner.
44. IMPLEMENTATION PHASES AND PRIORITIES
P0 — Mandatory Core

1. Repository and production audit.
2. Existing CMS remediation.
3. Secure owner authentication.
4. Secure browser access architecture.
5. Recipe creation and editing.
6. Category management.
7. Cuisine management.
8. Multiple image uploads.
9. Persistent drag-and-drop image ordering.
10. Cover and gallery role management.
11. BG/EN synchronization.
12. Recipe preview.
13. Safe publication.
14. Backup and recovery readiness.
15. Core security validation.
16. Complete end-to-end testing.

Do not prioritize dashboard decoration over these requirements.
P1 — Complete Administration Platform

* Modern responsive dashboard.
* Global media library.
* Bulk import and export.
* Advanced search and filters.
* Revision comparison.
* Role administration.
* Community moderation.
* SEO management.
* Editorial workflow.
* Operational reporting.
* Settings.
* Audit log UI.
* Backup UI.

P2 — Advanced Features

* Scheduled publication.
* Advanced editorial calendar.
* Optional configured automatic translation.
* Advanced similarity detection.
* Enhanced analytics integrations.
* Optional notification integrations.
* Performance improvements demonstrated through benchmarks.

Do not silently reduce the agreed scope.
If a P2 feature requires external configuration, payment or a decision from the owner, implement the safe internal prerequisites and explicitly document the blocker.
45. REQUIRED DOCUMENTATION AND OWNER GUIDE
Create or update:

* docs/admin/00-CURRENT-STATE-AUDIT.md
* docs/admin/01-FEATURE-GAP-MATRIX.md
* docs/admin/02-TARGET-ARCHITECTURE.md
* docs/admin/03-IMPLEMENTATION-PLAN.md
* docs/admin/04-SECURITY-THREAT-MODEL.md
* docs/admin/05-DATA-MODEL.md
* docs/admin/06-MEDIA-MANAGEMENT.md
* docs/admin/07-TAXONOMY-MANAGEMENT.md
* docs/admin/08-AUTHENTICATION-RBAC.md
* docs/admin/09-PUBLICATION-WORKFLOW.md
* docs/admin/10-BACKUP-RESTORE.md
* docs/admin/11-DEPLOYMENT-RUNBOOK.md
* docs/admin/12-ADMIN-USER-GUIDE-BG.md
* docs/admin/13-QA-TEST-RESULTS.md
* docs/admin/14-SECURITY-VALIDATION.md
* docs/admin/15-MIGRATION-REPORT.md
* docs/admin/16-PRODUCTION-READINESS.md
* docs/admin/17-OWNER-ACTIONS-REQUIRED.md
* docs/admin/18-FINAL-ACCEPTANCE-REPORT.md

The Bulgarian owner guide must explain, preferably with screenshots:

* How to access the administration portal.
* How to sign in.
* How to configure MFA.
* How to create a recipe.
* How to add categories.
* How to add world cuisines.
* How to upload ten or more photographs.
* How to reorder photographs.
* How to select a cover.
* How to change the hero photograph.
* How to assign photographs to steps.
* How to edit the English version.
* How to preview changes.
* How to publish a recipe.
* How to restore an earlier revision.
* How to restore an archived recipe.
* How to create a backup.
* How to recover access safely.

Do not require technical knowledge for routine owner operations.
46. PRODUCTION DEPLOYMENT GATE
Before requesting production deployment approval, provide:

1. Exact branch name.
2. Commit references.
3. Changed files.
4. Architectural changes.
5. Database migrations.
6. Dependency changes.
7. Infrastructure changes.
8. Security implications.
9. Data migration report.
10. Test results.
11. Browser screenshots.
12. Backup strategy.
13. Rollback procedure.
14. Estimated resource requirements based on measurements.
15. Outstanding owner decisions.
16. Exact deployment instructions.
17. Exact owner bootstrap or recovery procedure.
18. Secure administration access configuration.

Do not execute the production deployment before approval.
Do not claim that the final production URL works until it has been tested with the actual authorized owner identity.
47. DEFINITION OF DONE
The project may be declared complete only when:

* The owner can securely access the administration interface.
* Authentication works.
* Authorization is enforced server-side.
* New categories can be created through the browser.
* New world cuisines can be created through the browser.
* New recipes can be created through the browser.
* Existing recipes can be edited.
* Multiple photographs can be uploaded.
* Photographs can be reordered visually.
* Photo ordering persists across sessions and restarts.
* Cover selection works.
* Gallery management works.
* Preparation-step image association works.
* Bulgarian and English content stays consistent.
* Existing content is preserved.
* Drafts remain private.
* Publication works.
* Rollback works.
* Revision restoration works.
* Backups can be created.
* Restoration has been tested.
* Existing public functionality continues to work.
* Critical security tests pass.
* Mandatory acceptance tests pass.
* Owner documentation is complete.
* No critical unresolved defect remains.

Do not declare completion based solely on successful compilation.
Do not declare completion based solely on documentation.
Do not declare completion based solely on mocked browser screenshots.
Distinguish local completion, staging validation and production verification.
48. FINAL IMPLEMENTATION REPORT
At the end, provide a structured report containing:
Executive Summary
Explain what was implemented and what remains blocked.
Feature Matrix
For every requirement, include:

* Requirement ID.
* Implementation status.
* Implementation files.
* Test case.
* Test result.
* Evidence.
* Remaining limitation.

Security Report
Include remediated findings and unresolved risks.
Data Integrity Report
Compare pre-implementation and post-implementation content inventories.
Testing Report
Include actual commands, exit codes, test counts and failures.
Owner Actions
Clearly identify actions requiring the owner's participation.
Production Status
Explicitly distinguish:

* Implemented locally.
* Tested locally.
* Validated in staging.
* Ready for production approval.
* Deployed.
* Verified in production.

Never fabricate evidence.
49. EXECUTION INSTRUCTION
START NOW.
First inspect the repository and current CMS implementation.
Determine what already works.
Identify missing or broken functionality.
Prioritize secure administration access, recipe management, category management, cuisine management and persistent image reordering.
Create the implementation plan and begin non-destructive implementation immediately.
Continue through the defined phases, subject to required security and production approval gates.
Do not stop at an architecture proposal.
Do not build a parallel CMS.
Do not make unauthorized production changes.
Do not improvise with existing culinary content.
Preserve all existing recipes and photographs.
Build a complete, reliable, professional Recipe Management CMS that the website owner can operate independently through the browser.
END OF MASTER IMPLEMENTATION PROMPT.


ако удариш лимит на сесията възобновяваш когато можеш
