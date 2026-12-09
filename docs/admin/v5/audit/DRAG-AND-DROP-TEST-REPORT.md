# Влачене и пускане – отчет

Източник: финалният прогон (`qa-output/admin-v5-audit/final`, копие в `evidence/final/`) – 3 независими повторения, всяко от чисти тестови данни в изолиран Docker; истински Chromium (Playwright). „Начално“ е одитът преди поправките (`evidence/initial/`).

Мишка (за снимката, картата и дръжката), клавиатура (Alt+стрелки/Home/End), меню „Още“, групи, отмяна/връщане, автоматично превъртане в галерия с 50 снимки, докосване на телефон (CDP). Всяка проверка сравнява реда на екрана, на сървъра и номерацията.

| Проверка | Какво | Начално (08becd8) | Финално: повторения 1 / 2 / 3 | Подробности (повторение 1) |
|---|---|---|---|---|
| MOVE-001 | влачене на IMG10 (за самата снимка) на позиция 1 | PASS | PASS / PASS / PASS | IMG10 първа: IMG10,IMG01,IMG02,IMG03,IMG04,IMG05,IMG06,IMG07,IMG08,IMG09 |
| MOVE-017 | заглавната (IMG10) остава заглавна след местенето | PASS | PASS / PASS / PASS | cover IMG10 |
| MOVE-002 | влачене на IMG01 на последна позиция | PASS | PASS / PASS / PASS | IMG01 последна: IMG10,IMG02,IMG03,IMG04,IMG05,IMG06,IMG07,IMG08,IMG09,IMG01 |
| MOVE-003 | местене между редове (позиция 5 → 2) | PASS | PASS / PASS / PASS | между редове: IMG10,IMG05,IMG02,IMG03,IMG04,IMG06,IMG07,IMG08,IMG09,IMG01 |
| MOVE-004 | местене между колони в един ред (позиция 4 → 6) | FAIL | PASS / PASS / PASS | между колони: IMG10,IMG05,IMG02,IMG04,IMG06,IMG03,IMG07,IMG08,IMG09,IMG01 |
| MOVE-005 | от средата в началото (позиция 6 → 1) | PASS | PASS / PASS / PASS | в началото: IMG03,IMG10,IMG05,IMG02,IMG04,IMG06,IMG07,IMG08,IMG09,IMG01 |
| MOVE-006 | от средата в края през „Още → Премести в края“ | PASS | PASS / PASS / PASS | в края: IMG03,IMG10,IMG05,IMG02,IMG06,IMG07,IMG08,IMG09,IMG01,IMG04 |
| MOVE-007 | влачене с мишка за дръжката ⠿ | PASS | PASS / PASS / PASS | с дръжката: IMG05,IMG03,IMG10,IMG02,IMG06,IMG07,IMG08,IMG09,IMG01,IMG04 |
| MOVE-008 | влачене за видимата карта (полето с размера под снимката) | FAIL | PASS / PASS / PASS | за картата: IMG05,IMG02,IMG03,IMG10,IMG06,IMG07,IMG08,IMG09,IMG01,IMG04 |
| MOVE-009 | клавиатура: Alt+→ и Alt+Home | PASS | PASS / PASS / PASS | Alt+Home: IMG02,IMG05,IMG03,IMG10,IMG06,IMG07,IMG08,IMG09,IMG01,IMG04 |
| MOVE-010 | директно на позиция 7 през „Още → Премести на позиция…“ | PASS | PASS / PASS / PASS | позиция 7: IMG05,IMG03,IMG10,IMG06,IMG07,IMG08,IMG02,IMG09,IMG01,IMG04 |
| MOVE-011 | Escape по време на влачене отказва местенето | PASS | PASS / PASS / PASS | без промяна: IMG05,IMG03,IMG10,IMG06,IMG07,IMG08,IMG02,IMG09,IMG01,IMG04 |
| MOVE-012 | пускане извън галерията (над страничното меню) не мести снимката | PASS | PASS / PASS / PASS | без промяна: IMG05,IMG03,IMG10,IMG06,IMG07,IMG08,IMG02,IMG09,IMG01,IMG04 |
| MOVE-015 | натискане на „Изтрий“ и изместване на мишката не започва влачене и не изтрива | PASS | PASS / PASS / PASS | без промяна: IMG05,IMG03,IMG10,IMG06,IMG07,IMG08,IMG02,IMG09,IMG01,IMG04 |
| MOVE-016 | след влаченията прегледът на цял екран не е отворен | PASS | PASS / PASS / PASS |  |
| MENU-001 | менюто „Още“ има отделни „наляво“, „надясно“, „нагоре“, „надолу“; „надолу“ мести с един ред | — | PASS / PASS / PASS | надолу с 3 места: IMG03,IMG10,IMG06,IMG05,IMG07,IMG08,IMG02,IMG09,IMG01,IMG04 |
| MOVE-013 | дълго влачене в галерия с 50 снимки: автоматично превъртане до позиция 1 | — | PASS / PASS / PASS | F50 първа: F50,F01,F02,F03,F04,F05,F06,F07,F08,F09,F10,F11,F12,F13,F14,F15,F16,F17,F18,F19,F20,F21,F22,F23,F24,F25,F26,F27,F28,F29,F30,F31,F32,F33,F34,F35,F36,F37,F38,F39,F40,F41,F42,F43,F44,F45,F46,F47,F48,F49 |
| UNDO-001 | Ctrl+Z отменя последното местене и на сървъра; Ctrl+Shift+Z го прилага отново | PASS | PASS / PASS / PASS | redo: redo: IMG10,IMG06,IMG05,IMG07,IMG08,IMG02,IMG09,IMG01,IMG04,IMG03 |
| SEL-001 | избор на несъседни снимки (1, 4, 6) – брояч „Избрани: 3“ | PASS | PASS / PASS / PASS | Избрани: 3 снимки ⇤ В началото В края ⇥  |
| SEL-002 | групата се мести в края, като пази относителния ред | PASS | PASS / PASS / PASS | група в края: IMG06,IMG05,IMG08,IMG09,IMG01,IMG04,IMG03,IMG10,IMG07,IMG02 |
| SEL-003 | групата (още избрана) се мести в началото | PASS | PASS / PASS / PASS | група в началото: IMG10,IMG07,IMG02,IMG06,IMG05,IMG08,IMG09,IMG01,IMG04,IMG03 |
| SEL-004 | групата се мести в средата (позиция 4) | PASS | PASS / PASS / PASS | група на позиция 4: IMG06,IMG05,IMG08,IMG10,IMG07,IMG02,IMG09,IMG01,IMG04,IMG03 |
| SEL-005 | влачене на една от избраните мести цялата група (през редове) | PASS | PASS / PASS / PASS | групата влачена: IMG06,IMG05,IMG08,IMG09,IMG01,IMG04,IMG03,IMG10,IMG07,IMG02 |
| SEL-006 | отмяна и връщане на групово местене | PASS | PASS / PASS / PASS | undo ok; redo: IMG06,IMG05,IMG08,IMG09,IMG01,IMG04,IMG03,IMG10,IMG07,IMG02 |
| SEL-007 | „Премахни избора“ изчиства избора | PASS | PASS / PASS / PASS |  |
| SEL-008 | Shift + отметка избира поредица (2..5) | PASS | PASS / PASS / PASS | избрани 4 |
| SEL-009 | Ctrl + щракване върху снимката я добавя към избора (без да отваря прегледа) | FAIL | PASS / PASS / PASS | избрани 1, преглед 0 |
| SEL-010 | „Избери всички“ избира точно снимките на рецептата | PASS | PASS / PASS / PASS | 10 |
| TOUCH-001 | телефон (докосване): задържане върху снимката и влачене мести снимката | FAIL | PASS / PASS / PASS | IMG07,IMG09,IMG05 → IMG05,IMG07,IMG09; от (114,529) към (56,251) при екран 390×844 |
| TOUCH-002 | телефон: кратко докосване на снимката отваря прегледа; задържане без местене я избира | PASS | PASS / PASS / PASS | преглед 1, избрани 1 |

Общо изпълнения: PASS 90
