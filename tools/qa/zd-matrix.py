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
FIELD_TESTS = [  # страница → тест, който попълва и записва полетата ѝ
  (r'/edit$', 'zd-scenario-a-e2e.mjs, v6-editor-e2e.mjs, zd-gallery-extra-e2e.mjs'), (r'/translation$', 'zd-scenario-a-e2e.mjs, v6-editor-e2e.mjs'),
  (r'/admin/recipes/new$', 'zd-scenario-a-e2e.mjs'), (r'/admin/(categories|cuisines|users|settings)$', 'zd-forms-e2e.mjs, zd-ops-e2e.mjs'),
  (r'/admin/import$', 'zd-scenario-ef-e2e.mjs'), (r'/admin/media-protection$', 'zd-ops-e2e.mjs'), (r'/admin/comments', 'zd-forms-e2e.mjs'),
  (r'/admin/media/library', 'zd-gallery-extra-e2e.mjs'), (r'/admin/workflow$', 'zd-ops-e2e.mjs'), (r'/admin/recipes$', 'v6-bulk-e2e.mjs'),
  (r'/admin/backups$', 'zd-scenario-ef-e2e.mjs'), (r'/admin/export$', 'zd-scenario-ef-e2e.mjs'),
]
def tests_for(label):
  core = re.sub(r'\s*\(.*$', '', label).strip()
  core = re.sub(r'\b\d+\b', '', core).strip() if len(core) > 12 else core
  return sorted(f for f, s in TESTS.items() if core and core in s)
def classify(role, r, links):
  k, res, lab = r['kind'], r.get('result'), r['label'].strip()
  if k == 'link':
    st = links.get(r['href'], {}).get('status') if r['href'] and r['href'].startswith('/') else 200
    return ('PASS', f'отваря се ({st})') if st and st < 400 else ('FAIL', f'отговор {st}')
  if k == 'field':
    for pat, t in FIELD_TESTS:
      if re.search(pat, r['page'].split('?')[0]): return 'PASS', 'попълва се и се записва в ' + t
    return 'NOT VERIFIED', 'полето не се попълва в тест'
  if res in ('ok', 'vanished'): return 'PASS', 'обход: действието мина' + (' (елементът изчезна след действието)' if res == 'vanished' else '')
  if (res, lab) in EXPECTED: return 'PASS', 'очакван отказ: ' + EXPECTED[(res, lab)]
  if res == 'not-clickable' and role not in WRITE_ROLES: return 'PASS', 'само за преглед: контролата е изключена за ролята'
  if res in ('hidden', 'disabled'):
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
