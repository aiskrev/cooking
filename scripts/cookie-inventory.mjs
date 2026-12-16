// Записва docs/COOKIE-INVENTORY.md от src/lib/consent/inventory.ts. Пускане: node scripts/cookie-inventory.mjs
import fs from 'node:fs';
import { inventory, retired } from '../src/lib/consent/inventory.ts';

const scopes = { public: 'Всички посетители', account: 'Само с профил', admin: 'Само за администраторите', infra: 'Възможни от мрежата на Cloudflare (не са наблюдавани)' };
const cell = (s) => s.replaceAll('|', '\\|');
export const render = () => `# Списък на бисквитките и записите в браузъра

Този файл се прави автоматично от \`src/lib/consent/inventory.ts\` с \`node scripts/cookie-inventory.mjs\`. Не го редактирайте на ръка.
Тестът \`tests/consent-inventory.test.mjs\` сравнява списъка с кода: нов запис без описание спира проверката.

${Object.entries(scopes).map(([k, title]) => `## ${title}

| Име | Вид | За какво е | Кога | Срок | Доставчик | Изпраща ли се към сървър |
| --- | --- | --- | --- | --- | --- | --- |
${inventory.filter((i) => i.scope === k).map((i) => `| \`${i.name}\` | ${i.kind === 'cookie' ? 'бисквитка' : i.kind} | ${cell(i.purpose.bg)} | ${cell(i.when.bg)}${i.feature === 'ebag' ? ' (само при включена функция eBag)' : ''} | ${cell(i.duration.bg)} | ${i.provider.bg} | ${i.sent ? 'да' : 'не'} |`).join('\n')}
`).join('\n')}
При работа без HTTPS (само локално) бисквитките за вход са с имена \`msid\` и \`rsid\`, защото представката \`__Host-\` изисква HTTPS.
От двата записа \`cookie-notice-v2\` и \`cookie-consent-v1\` се ползва само единият – според режима на работа.

## Премахнати

Не се създават и се изтриват от браузъра при следващо посещение: ${retired.map((r) => `\`${r.name}\``).join(', ')}.

## Незадължителни услуги

Няма. Ако бъде добавена услуга, тя се описва в \`src/lib/consent/registry.ts\` (виж COOKIE-CONSENT-OPERATIONS.md).
`;
if (process.argv[1]?.endsWith('cookie-inventory.mjs')) fs.writeFileSync(new URL('../docs/COOKIE-INVENTORY.md', import.meta.url), render());
