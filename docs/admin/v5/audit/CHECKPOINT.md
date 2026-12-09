# CHECKPOINT — строг одит на v5 (2026-12-09)

Клон `audit/admin-cms-v5-verification-remediation` (worktree `D:\Projects\recipes-v5audit`), върху
`feature/admin-cms-v5-premium-ux` @ 08becd8 (PR #68).

## Фази
| Фаза | Състояние |
|---|---|
| 1 Изисквания | ГОТОВО – `ORIGINAL-V5-REQUIREMENTS.md` |
| 2 Изходно състояние в Git | ГОТОВО – `00-BASELINE.md` |
| 3 Изолирана среда | ГОТОВО – `tools/qa/run-v5-audit.sh`, `run-v5-gallery.sh`, `run-v5-staging.sh` |
| 4 Опис на данните преди | ГОТОВО – `*-BEFORE.*`, `DATA-INTEGRITY-BASELINE.json` |
| 5–15 Начален одит | ГОТОВО – `INITIAL-AUDIT-REPORT-BG.md` (be97d38) |
| 16 Регистър на дефектите | ГОТОВО – `DEFECT-REGISTER.csv`, 20 дефекта, всички FIXED |
| 17 Поправки | ГОТОВО – df56072, 9458051, 80bbe90 |
| 18 Втори проход ×3 | ГОТОВО – 339/339, e2e 171/171, CMS 206/206 |
| 19 Сценарий на собственика и стейджинг | ГОТОВО – 42/42, публикуване, BG/EN страници |
| 20 Резервно копие и възстановяване | ГОТОВО – 5/5 |
| 21 Документи по §48/§49 | ГОТОВО |
| Сливане / внедряване | НЕ е част от одита – чака собственика |

## Как се повтаря
```
bash tools/qa/run-v5-audit.sh 3 qa-output/admin-v5-audit/final
bash tools/qa/run-v5-gallery.sh 3
bash tools/qa/run-v5-staging.sh qa-output/admin-v5-audit/staging-final4
node tools/qa/audit-matrix.mjs qa-output/admin-v5-audit/final docs/admin/v5/audit/FINAL-REQUIREMENTS-MATRIX qa-output/admin-v5-audit/staging-final4
node tools/qa/audit-reports.mjs qa-output/admin-v5-audit/final docs/admin/v5/audit/evidence/initial/audit-main-run1.json qa-output/admin-v5-audit/staging-final4 docs/admin/v5/audit
```
Trace файловете на Playwright (`owner-trace-*.zip`) остават само в `qa-output/` – съдържат бисквитката на тестовата сесия.
