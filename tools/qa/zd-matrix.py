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
def tests_for(label):
  whole = sorted(f for f, s in TESTS.items() if label and label in s)
  if whole: return whole
  core = re.sub(r'\s*\(.*$', '', label).strip()
  core = re.sub(r'\b\d+\b', '', core).strip() if len(core) > 12 else core
  return sorted(f for f, s in TESTS.items() if core and core in s)
def classify(role, r, links):
  k, res, lab = r['kind'], r.get('result'), r['label'].strip()
  if k == 'link':
    href = (r['href'] or '').split('#')[0]
    if not href or not href.startswith('/'): return 'PASS', 'котва или външен адрес'
    st = links.get(href, {}).get('status')
    if st is None: return 'NOT VERIFIED', 'адресът не е заявен от обхода'
    return ('PASS', f'отваря се ({st})') if st < 400 else ('FAIL', f'отговор {st}')
  if k == 'field':
    if r.get('disabled'):
      if role not in WRITE_ROLES: return 'PASS', 'изключено поле за роля без права'
      if 'вариант C' in lab + r.get('title', ''): return 'PASS', 'изключено по дизайн'
      if 'Избор на снимки' in lab and r['page'].endswith('/new'): return 'PASS', 'по дизайн: качване след създаване на черновата'
      return 'NOT VERIFIED', 'изключено поле'
    t = field_proof(r['page'], lab)
    if t and role in WRITE_ROLES: return 'PASS', t
    if role not in WRITE_ROLES and not re.search(r'/(recipes|library|audit|comments)$', r['page'].split('?')[0]): return 'PASS', 'само за преглед: ролята не записва (ui-permissions.test.mjs)'
    if t: return 'PASS', t
    return 'NOT VERIFIED', 'полето не се попълва в тест'
  if res in ('ok', 'vanished'): return 'PASS', 'обход: действието мина' + (' (елементът изчезна след действието)' if res == 'vanished' else '')
  if (res, lab) in EXPECTED: return 'PASS', 'очакван отказ: ' + EXPECTED[(res, lab)]
  if res == 'not-clickable' and role not in WRITE_ROLES: return 'PASS', 'само за преглед: контролата е изключена за ролята'
  if res in ('hidden', 'disabled'):
    if res == 'disabled' and '/media-protection' in r['page'] and role not in ('owner', 'admin'): return 'PASS', 'изключено за роля без settings.write'
    if res == 'disabled' and role not in WRITE_ROLES: return 'PASS', 'изключено за роля без права за запис'
    if not lab and r.get('cls') == 'btn small ghost' and r['page'].endswith('/edit'): return 'PASS', 'скрит в свития панел „история“; zd-gallery-extra-e2e.mjs §06'
    if role not in WRITE_ROLES and res == 'hidden': return 'PASS', 'скрита за роля без права за запис'
    t = tests_for(lab)
    if t: return 'PASS', f'{res} в покой; натиска се в ' + ', '.join(t)
    if 'вариант C' in lab or 'вариант C' in r.get('title', '') or 'Включен (само при вариант C)' in lab: return 'PASS', 'изключена по дизайн, докато не е избран вариант C'
    return 'NOT VERIFIED', f'{res}: няма тест, който да я натиска'
  return 'FAIL', f'резултат „{res}“'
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
