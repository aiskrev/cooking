# Разширения на проверката на качеството

Всеки файл `*.mjs` тук се зарежда автоматично от `scripts/quality/core.mjs` (команден ред, CI и администрацията).

Нова проверка: изнесете `checks`.

```js
export const checks = [{
  id: 'prices-valid', module: 'features', title: 'Срок на цените', scope: 'recipe', // или 'global'
  run({ slug, bg, en }, emit, ctx) {
    emit({ code: 'price-expired', severity: 'warning', certainty: 'proven', slug, cause: '…', evidence: '…', expected: '…', actual: '…' });
  },
}];
```

Покритие на новите данни (хранителни стойности, източници, цени, региони, замени): извикайте `registerCoverage()` – редът вече съществува в
обхвата и дотогава стои „пропуснато“ с причина.

```js
import { registerCoverage } from '../checks/features.mjs';
registerCoverage({ id: 'nutrition', items: (ctx) => ctx.published().map(({ slug }) => ({ slug, ok: hasData(slug), reason: 'няма хранителни данни' })) });
```

Проверките само четат. Поле `fix` се отказва: бъдеща корекция изисква преглед, разлика, потвърждение и възстановяване.
