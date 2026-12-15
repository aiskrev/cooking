# §26/§30/§36: единен опис на контролите (контрола × роля × състояние) и матрица UI → backend → тест, от обхода по роли
# (zd-crawl) и браузърните тестове. Употреба: py -X utf8 tools/qa/zd-matrix.py <crawl-*.json…>  → docs/admin/functional-remediation/CONTROL-MATRIX.md
import json, re, sys, glob, os, collections
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
QA = os.path.join(ROOT, 'tools', 'qa')
TESTS = {f: open(os.path.join(QA, f), encoding='utf8').read() for f in os.listdir(QA) if re.match(r'(zd-(?!crawl|seed|contract)|v6-(editor|lifecycle|bulk|a11y)|e2e-v5-gallery).*\.mjs$', f)}
WRITE_ROLES = {'owner', 'admin', 'editor', 'editorpub'}
# очаквани резултати при обхода (празна форма, празно въвеждане, вече активно) – всеки е проверен и с попълнени данни в посочения тест
EXPECTED = {
  ('http-error', 'Създай чернова'): 'празна рецепта → 422 с видима грешка; с данни: zd-scenario-a-e2e.mjs',
  ('http-error', 'Сух преглед'): 'без файл → 422 „Няма данни за внос.“; с файл: zd-scenario-ef-e2e.mjs',
  ('no-effect', 'Добави категорията'): 'задължително поле празно (браузърна проверка); с данни: zd-forms-e2e.mjs',
  ('no-effect', 'Добави кухнята'): 'задължително поле празно; с данни: zd-forms-e2e.mjs',
  ('no-effect', 'Създай'): 'задължителни полета празни; с данни: zd-forms-e2e.mjs',
  ('no-effect', 'Смени паролата'): 'задължителни полета празни; с данни: zd-forms-e2e.mjs',
  ('already-active', 'Заглавна: снимка 1'): 'снимката вече е заглавна (aria-pressed=true); смяна: e2e-v5-gallery.mjs',
}
# полета: PASS само ако конкретен тест ги попълва и проверява записаното. (1) zd-fields-e2e записва списък „covered“ (страница, етикет);
# (2) полетата извън него са изброени тук поотделно, със сценария, който ги попълва и проверява резултата.
FIELD_EVIDENCE = [  # (страница, етикет, доказателство)
  (r'/story$', r'Заглавие на етапа|Описание \(alt\)|Подпис \(|Стъпка от', 'zd-ops-e2e.mjs §05'),
  (r'/watermark$', r'^(custom|role|position|scale|opacity|mode|dx|dy|secondary)$|Собствена настройка|Вторичен знак', 'zd-ops-e2e.mjs §05'),
  (r'/admin/settings$', r'парола', 'zd-forms-e2e.mjs (смяна на паролата)'),
  (r'/admin/users$', r'^(Име|Имейл|Роля)$|Начална парола', 'zd-forms-e2e.mjs (нов потребител)'),
  (r'/admin/categories$', r'Име на български|Name in English', 'zd-forms-e2e.mjs (нова категория)'),
  (r'/admin/import$', r'ZIP файл|^Файл$', 'zd-scenario-ef-e2e.mjs E1/E2'),
  (r'/admin/comments', r'Отговор от редакцията', 'zd-ops-e2e.mjs §06'),
  (r'/admin/media/library$', r'В рецепта', 'zd-gallery-extra-e2e.mjs §05'),
  (r'/edit$', r'Позволи и вече качени|Избор на снимки', 'e2e-v5-gallery.mjs (качване, вкл. дубликати)'),
  (r'/edit$', r'Описание на снимката|Подпис на снимката|Произход на снимката|Към стъпка', 'zd-gallery-extra-e2e.mjs §03; описанията – zd-scenario-a-e2e.mjs'),
  (r'/recipes/new$', r'Снимка към стъпка', 'без снимки изборът има само „без“; смяната – zd-fields-e2e.mjs (редактор)'),
  (r'/edit$', r'^Избери снимка', 'zd-gallery-extra-e2e.mjs §01–02'),
  (r'/edit$', r'Заглавна снимка|Отделен герой|Социална снимка', 'zd-gallery-extra-e2e.mjs §03'),
  (r'/edit$', r'Размер на снимките|Изрязване на миниатюрите', 'e2e-v5-gallery.mjs (настройки на изгледа)'),
  (r'/edit$', r'Върни подредба от историята', 'e2e-v5-gallery.mjs (история на подредбата)'),
]
def npage(p): return re.sub(r'qa-[a-z0-9-]+', 'qa-*', p.split('?')[0])
def nlabel(s):
  s = re.sub(r'(?<=.{4})(Всичк|По всяко|По име|По рецепта).*$', '', s)             # етикетът на select включва и опциите му
  s = re.sub(r'Съставка \([^)]*\)', 'Съставка', s)                                # количеството в етикета идва от данните
  s = re.sub(r'^(Ред на|Родител на|Корица на) .*', r'\1 *', s)                      # един и същ контрол на всеки ред категория
  return re.sub(r'\s+', ' ', re.sub(r'\d+', '#', re.sub(r'qa-[a-z0-9-]+', 'qa-*', s))).strip()[:60]
COVERED = []
for f in glob.glob(os.path.join(ROOT, os.environ.get('FIELDS_JSON', 'qa-output/zd-clean/run3/*/fields-run*.json'))):
  COVERED += [(npage(x['page']), nlabel(x['label'])) for x in json.load(open(f, encoding='utf8'))['covered']]
def field_proof(page, label):
  p, l = npage(page), nlabel(label)
  for cp, cl in COVERED:
    if cp == p and (cl == l or (len(cl) > 8 and (l.startswith(cl) or cl.startswith(l)))): return 'zd-fields-e2e.mjs (попълване, запис, презареждане)'
  for pat, lp, t in FIELD_EVIDENCE:
    if re.search(pat, page.split('?')[0]) and re.search(lp, label): return t
  return None
# Действия: PASS само за (страница, контрола), за които конкретен сценарий натиска контролата и проверява резултата, и само за
# ролята, с която сценарият се изпълнява (собственик). Всичко друго остава NOT VERIFIED, дори да е натиснато при обхода.
EV = {
  'A': 'zd-scenario-a', 'G': 'zd-gallery-extra', 'D': 'zd-destructive', 'F': 'zd-forms', 'O': 'zd-ops', 'R': 'zd-resilience',
  'E': 'zd-scenario-ef', 'B': 'v6-bulk', 'V': 'v6-editor / v6-lifecycle', 'P': 'zd-fields', 'W': 'e2e-v5-gallery',
}
ACTION_EVIDENCE = [  # (страница, етикет, сценарий)
  (r'^/admin$', r'^Одобри$', 'D'),
  (r'^/admin/recipes$', r'^(Архивирай|Изтрий|Премести|Маркирай за публикуване|Премахни от сайта)$|^Избери ', 'B'),
  (r'^/admin/recipes$', r'^Изчисти избора$', 'O'), (r'^/admin/recipes$', r'^Филтрирай$', 'P'),
  (r'/recipes/new$', r'^Създай чернова$', 'P'),
  (r'/edit$', r'^(Запази)$', 'A'), (r'/edit$', r'^Публикувай рецептата$', 'A'),
  (r'/edit$', r'^\+ (Нова група съставки|Нова стъпка)$|^Изтрий (стъпката|съставката)$|^Премести групата нагоре$', 'G'),
  (r'/edit$', r'^\+ Съставка$', 'A'),
  (r'/edit$', r'^(В края ⇥|⇤ В началото|На позиция…|↶ Отмени|↷ Върни|Премахни избора|🗑 Изтрий избраните|Копирай в друга рецепта|Премести в друга рецепта|Отделен герой|Социална снимка|Заглавна снимка|Завърти на 90 градуса)$', 'G'),
  (r'/edit$', r'^Избери снимка', 'G'), (r'/edit$', r'^(По-стара подредба от историята|)$', 'G'),
  (r'/edit$', r'^(Изтрий рецептата|Дублирай)$', 'D'), (r'/edit$', r'^Опитай отново$', 'R'),
  (r'/edit$', r'^(Направи снимка \d+ заглавна|Изтрий снимка \d+|Още действия за снимка|Премести снимка \d+|Заглавна: снимка|Избери всички)', 'W'),
  (r'/edit$', r'^(Българска|Френска|Италианска|Британска|Японска|Корейска|Тайландска|Китайска|Виетнамска|Индонезийска|Индийска|Сингапурска|Азиатска|Покажи бележка|Снимките са илюстративни|Препоръчана|Преоразм)', 'P'),
  (r'/translation$', r'^Запази превода$|прегледан', 'P'), (r'/translation$', r'^Преводът е актуален$', 'A'), (r'/translation$', r'^Създай чернова на превода$', 'A'),
  (r'/story$', r'^Запази разказа$', 'O'), (r'/watermark$', r'^(Запази|Върни към глобалните)$|Собствена настройка', 'O'),
  (r'^/admin/publish$', r'^Публикувай промените', 'D'), (r'^/admin/workflow$', r'^(За преглед|Изпълни дължимите сега)$', 'O'),
  (r'^/admin/categories$', r'^(Добави категорията|Запази|Преименувай / обедини)$|^Архив ', 'F'),
  (r'^/admin/cuisines$', r'^(Добави кухнята|Архивирай|Редактирай|Слей в…)$', 'F'),
  (r'^/admin/media/library$', r'^(Копирай|Премести)$|^Избери umxo', 'G'), (r'^/admin/media/library$', r'^Филтрирай$', 'P'),
  (r'^/admin/comments', r'^(Блокирай автора|Игнорирай жалбите|Отговор|Публикувай отговора)$', 'O'), (r'^/admin/comments', r'^(Скрий|Изтрий|Одобри|Отхвърли)$', 'F'), (r'^/admin/comments', r'^Търси$', 'P'),
  (r'^/admin/duplicates$', r'^Сканирай', 'D'),
  (r'^/admin/import$', r'^(Сух преглед|Внеси като чернови)$', 'E'),
  (r'^/admin/backups$', r'^(Направи копие)$|Оригинални снимки', 'D'),
  (r'^/admin/site-settings$', r'^Запази$', 'P'), (r'^/admin/media-protection$', r'^Запази$', 'O'),
  (r'^/admin/users$', r'^(Изключи|Може да публикува|Нова парола|Създай)$|^Прекрати сесиите', 'F'),
  (r'^/admin/audit$', r'^Филтрирай$', 'P'),
  (r'^/admin/settings$', r'^(Направи копие сега|Прекрати всички други сесии)$', 'D'), (r'^/admin/settings$', r'^Настрой двустепенна', 'O'), (r'^/admin/settings$', r'^Смени паролата$', 'F'),
]
def action_proof(page, label):
  path = page.split('?')[0]
  for pat, lp, key in ACTION_EVIDENCE:
    if re.search(pat, path) and re.search(lp, label): return EV[key]
  return None
def classify(role, r, links):
  k, res, lab = r['kind'], r.get('result'), r['label'].strip()
  if k == 'link':
    href = (r['href'] or '').split('#')[0]
    if not href or not href.startswith('/'): return 'NOT VERIFIED', 'котва или външен адрес – не се следва от обхода'
    st = links.get(href, {}).get('status')
    if st is None: return 'NOT VERIFIED', 'адресът не е заявен от обхода'
    return ('PASS', f'отваря се ({st}) при обхода с тази роля') if st < 400 else ('FAIL', f'отговор {st}')
  owner = role == 'owner'
  if k == 'field':
    t = field_proof(r['page'], lab)
    if owner and t and not r.get('disabled'): return 'PASS', t
    return 'NOT VERIFIED', 'попълване и запис не са проверени за тази роля/състояние'
  if res == 'http-error' and (res, lab) not in EXPECTED: return 'FAIL', 'грешка при натискане'
  t = action_proof(r['page'], lab)
  if owner and t: return 'PASS', 'натиска се и резултатът се проверява в ' + t
  if res in ('ok', 'already-active'): return 'NOT VERIFIED', 'натиснат при обхода без грешка; резултатът не е проверен'
  return 'NOT VERIFIED', f'обход: {res}'
rows = []; roles = []
for f in sorted(sys.argv[1:]):
  d = json.load(open(f, encoding='utf8')); roles.append(d['role'])
  forb = sum(p['status'] in (403, 404) for p in d['pages'])
  for r in d['controls']:
    st, why = classify(d['role'], r, d['links'])
    rows.append((d['role'], r['page'], r['kind'], r['label'].strip()[:70] or r.get('title', '')[:70] or r['tag'], (r.get('data') or r.get('href') or '')[:60], st, why))
uniq = sorted(set(rows))
by = collections.Counter(r[5] for r in uniq)
total = len(uniq); passed = by['PASS']
md = [f'# Опис на контролите и матрица UI → backend → тест\n',
  f'Генерирано от `tools/qa/zd-matrix.py` върху обхода по роли (`zd-crawl.mjs`) за ролите: {", ".join(sorted(roles))}. Единица = уникална двойка контрола × роля × страница/състояние (страницата носи състоянието: рецепта със снимки, без снимки, публикувана, чернова, превод и т.н.).\n',
  f'* Общо (знаменател): **{total}**', *[f'* {k}: {v}' for k, v in sorted(by.items())],
  f'* Покритие = проверени / всички = **{passed}/{total} = {passed / total * 100:.1f} %**; FAIL, BLOCKED и NOT VERIFIED не се броят за PASS.\n',
  '## По роли\n', '| Роля | Всички | PASS | NOT VERIFIED | FAIL |', '|---|---|---|---|---|']
for ro in sorted(roles):
  c = collections.Counter(r[5] for r in uniq if r[0] == ro)
  md.append(f'| {ro} | {sum(c.values())} | {c["PASS"]} | {c["NOT VERIFIED"]} | {c["FAIL"]} |')
md += ['', '## Непотвърдени и неуспешни (всички)\n', '| Роля | Страница | Вид | Контрола | Цел | Статус | Защо |', '|---|---|---|---|---|---|---|']
md += [f'| {r[0]} | `{r[1]}` | {r[2]} | {r[3].replace("|", "/")} | `{r[4].replace("|", "/")}` | {r[5]} | {r[6]} |' for r in uniq if r[5] != 'PASS']
md += ['', '## Пълна матрица (действия)\n', '| Роля | Страница | Контрола | Цел (endpoint / data) | Статус | Доказателство |', '|---|---|---|---|---|---|']
md += [f'| {r[0]} | `{r[1]}` | {r[3].replace("|", "/")} | `{r[4].replace("|", "/")}` | {r[5]} | {r[6]} |' for r in uniq if r[2] == 'action']
out = os.path.join(ROOT, 'docs', 'admin', 'functional-remediation', 'CONTROL-MATRIX.md')
open(out, 'w', encoding='utf8', newline='\n').write('\n'.join(md) + '\n')
print(total, dict(by), f'{passed / total * 100:.1f}%')
for r in uniq:
  if r[5] != 'PASS': print(' ', r[0], r[1], r[2], r[3][:40], '|', r[6][:70])
