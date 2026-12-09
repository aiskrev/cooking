# Достъпност – отчет (axe-core, WCAG 2.2 AA)

Източник: финалният прогон (`qa-output/admin-v5-audit/final`, копие в `evidence/final/`) – 3 независими повторения, всяко от чисти тестови данни в изолиран Docker; истински Chromium (Playwright). „Начално“ е одитът преди поправките (`evidence/initial/`).

axe-core (правилата wcag2a, wcag2aa, wcag21aa, wcag22aa) върху редактора, кошчето, списъка с рецепти, таблото и библиотеката. Критерий: без критични и сериозни нарушения. Подробностите (селектори, обяснение) са в `evidence/final/axe-run*-*.json`. Ръчно: всички действия в картата имат име (aria-label), клавиатурно местене, фокусът се връща след прегледа (VIEW-001), съобщения в aria-live.

| Проверка | Какво | Начално (08becd8) | Финално: повторения 1 / 2 / 3 | Подробности (повторение 1) |
|---|---|---|---|---|
| A11Y-editor | axe-core (WCAG 2.2 AA правила) на /admin/recipes/audit-a/edit: без критични/сериозни нарушения | FAIL | PASS / PASS / PASS |  |
| A11Y-trash | axe-core (WCAG 2.2 AA правила) на /admin/media/trash: без критични/сериозни нарушения | FAIL | PASS / PASS / PASS |  |
| A11Y-recipes | axe-core (WCAG 2.2 AA правила) на /admin/recipes: без критични/сериозни нарушения | FAIL | PASS / PASS / PASS |  |
| A11Y-dashboard | axe-core (WCAG 2.2 AA правила) на /admin: без критични/сериозни нарушения | FAIL | PASS / PASS / PASS |  |
| A11Y-library | axe-core (WCAG 2.2 AA правила) на /admin/media/library: без критични/сериозни нарушения | FAIL | PASS / PASS / PASS |  |

Общо изпълнения: PASS 15

## Нарушения по страници (всички нива)
| Прогон и страница | Нарушения |
|---|---|
| axe-run1-A11Y-dashboard | няма нарушения |
| axe-run1-A11Y-editor | няма нарушения |
| axe-run1-A11Y-library | няма нарушения |
| axe-run1-A11Y-recipes | няма нарушения |
| axe-run1-A11Y-trash | няма нарушения |
| axe-run2-A11Y-dashboard | няма нарушения |
| axe-run2-A11Y-editor | няма нарушения |
| axe-run2-A11Y-library | няма нарушения |
| axe-run2-A11Y-recipes | няма нарушения |
| axe-run2-A11Y-trash | няма нарушения |
| axe-run3-A11Y-dashboard | няма нарушения |
| axe-run3-A11Y-editor | няма нарушения |
| axe-run3-A11Y-library | няма нарушения |
| axe-run3-A11Y-recipes | няма нарушения |
| axe-run3-A11Y-trash | няма нарушения |

Поправено в одита: D-17 (непозволен aria-selected на картите и структурата на списъка) и контрастът на натиснатия бутон „Заглавна“ (4.01 → ≈ 6:1).
