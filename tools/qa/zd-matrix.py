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
# Покритие на полетата по (роля, страница, етикет): доказателствата са файловете fields-run*.json от zd-fields-e2e.mjs (ROLE=…), всеки
# записан със своята роля. Поле за роля, която не го е изпълнила, не се брои. Файл без роля (стар формат) е от собственика.
# Вид: ''/rw – попълнено, записано, презаредено, сравнено; readonly – неактивно за ролята и записът е отказан (403); view – поле за преглед.
COVERED = collections.defaultdict(list)   # (роля, страница) -> [(етикет, вид)]
def latest_fields():   # без FIELDS_JSON: най-новото изпълнение на run-zd-all.sh, което има доказателства за полетата
  runs = sorted({os.path.dirname(os.path.dirname(f)) for f in glob.glob(os.path.join(ROOT, 'qa-output', 'zd-clean', 'run*', '*', 'fields-run*.json'))},
                key=lambda d: int(re.sub(r'\D', '', os.path.basename(d)) or 0))
  return os.path.join(os.path.relpath(runs[-1], ROOT), '*', 'fields-run*.json') if runs else 'qa-output/zd-clean/run3/*/fields-run*.json'
for f in glob.glob(os.path.join(ROOT, os.environ.get('FIELDS_JSON') or latest_fields())):
  d = json.load(open(f, encoding='utf8'))
  for x in d['covered']:
    COVERED[(x.get('role') or d.get('role') or 'owner', npage(x['page']))].append((nlabel(x['label']), x.get('mode') or 'rw'))
FIELD_MODE_TEXT = {
  'rw': 'zd-fields-e2e.mjs (роля {role}: попълване, запис, презареждане, сравнение)',
  'readonly': 'zd-fields-e2e.mjs (роля {role}: само за четене – полето е неактивно и сървърът отказва записа с 403)',
  'view': 'zd-fields-e2e.mjs (роля {role}: поле за преглед – смяната му обновява прегледа, не записва)',
}
def field_proof(role, page, label):
  """(доказателство, вид) или (None, None). Само изпълнение със СЪЩАТА роля се брои."""
  p, l = npage(page), nlabel(label)
  for cl, mode in COVERED.get((role, p), []):
    if cl == l or (len(cl) > 8 and (l.startswith(cl) or cl.startswith(l))): return FIELD_MODE_TEXT[mode].format(role=role), mode
  # нова рецепта няма снимки: изборът „Снимка към стъпка“ има само „без снимка“, смяната му е проверена на редактора със същата роля
  if re.search(r'/recipes/new$', page) and l.startswith('Снимка към стъпка') and any(cl == l and m == 'rw' for cl, m in COVERED.get((role, '/admin/recipes/qa-*/edit'), [])):
    return 'zd-fields-e2e.mjs (роля %s: на нова рецепта няма снимки, изборът има само „без“; смяната е проверена на редактора със същата роля)' % role, 'rw'
  if role == 'owner':   # сценариите по-долу се изпълняват с профила на собственика
    for pat, lp, t in FIELD_EVIDENCE:
      if re.search(pat, page.split('?')[0]) and re.search(lp, label): return t, 'rw'
  return None, None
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
FIELD_REASONS = [  # (етикет, причина) за полетата, които тестът по роли не обхваща
  (r'^Name in English$', 'английското име не се показва никъде в администрацията, записът му не може да се прочете обратно през интерфейса (въвеждането е проверено само за българското)'),
  (r'^Избор на снимки|^Позволи и вече качени', 'качване на файл: проверено само за собственика (e2e-v5-gallery.mjs); за тази роля не е изпълнено'),
  (r'^Върни подредба от историята', 'връщане на подредба от историята: проверено само за собственика (e2e-v5-gallery.mjs); за тази роля не е изпълнено'),
  (r'^(Размер на снимките|Изрязване на миниатюрите)', 'настройка на изгледа на галерията: проверена само за собственика (e2e-v5-gallery.mjs); за тази роля не е изпълнена'),
]
def field_reason(role, r, mode):
  lab = r['label'].strip()
  for pat, why in FIELD_REASONS:
    if re.search(pat, lab): return why + (' (полето е неактивно на тази страница по замисъл и неактивното състояние не е проверено поведенчески)' if r.get('disabled') else '')
  return 'попълване и запис не са проверени за тази роля/състояние'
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
    t, mode = field_proof(role, r['page'], lab)
    if t and (mode == 'readonly' or not r.get('disabled')): return 'PASS', t, mode
    return 'NOT VERIFIED', field_reason(role, r, mode), None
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
    st, why, *rest = classify(d['role'], r, d['links'])
    rows.append((d['role'], r['page'], r['kind'], r['label'].strip()[:70] or r.get('title', '')[:70] or r['tag'], (r.get('data') or r.get('href') or '')[:60], st, why, (rest[0] if rest else None) or ''))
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
md += ['', '## Полета по роли (вид на доказателството)\n',
  'Полетата се броят по (роля, страница, етикет): поле за роля, която не го е изпълнила в `zd-fields-e2e.mjs`, не е PASS. „Запис“ = попълнено, записано, страницата презаредена, стойността сравнена; '
  '„само за четене“ = ролята няма право за запис, полето е неактивно и сървърът отказва записа с 403; „преглед“ = поле, което не записва (смяната му е проверена върху прегледа).\n',
  '| Роля | Полета | PASS запис | PASS само за четене | PASS преглед | NOT VERIFIED |', '|---|---|---|---|---|---|']
for ro in sorted(roles):
  fs_ = [r for r in uniq if r[0] == ro and r[2] == 'field']
  m = collections.Counter(r[7] for r in fs_ if r[5] == 'PASS')
  md.append(f'| {ro} | {len(fs_)} | {m["rw"]} | {m["readonly"]} | {m["view"]} | {sum(1 for r in fs_ if r[5] != "PASS")} |')
md += ['', '## Непотвърдени и неуспешни (всички)\n', '| Роля | Страница | Вид | Контрола | Цел | Статус | Защо |', '|---|---|---|---|---|---|---|']
md += [f'| {r[0]} | `{r[1]}` | {r[2]} | {r[3].replace("|", "/")} | `{r[4].replace("|", "/")}` | {r[5]} | {r[6]} |' for r in uniq if r[5] != 'PASS']
md += ['', '## Пълна матрица (действия)\n', '| Роля | Страница | Контрола | Цел (endpoint / data) | Статус | Доказателство |', '|---|---|---|---|---|---|']
md += [f'| {r[0]} | `{r[1]}` | {r[3].replace("|", "/")} | `{r[4].replace("|", "/")}` | {r[5]} | {r[6]} |' for r in uniq if r[2] == 'action']
out = os.path.join(ROOT, 'docs', 'admin', 'functional-remediation', 'CONTROL-MATRIX.md')
open(out, 'w', encoding='utf8', newline='\n').write('\n'.join(md) + '\n')
print(total, dict(by), f'{passed / total * 100:.1f}%')
for r in uniq:
  if r[5] != 'PASS': print(' ', r[0], r[1], r[2], r[3][:40], '|', r[6][:70])
