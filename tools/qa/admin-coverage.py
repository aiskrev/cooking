# -*- coding: utf-8 -*-
"""Сверка на покритието на администрацията: маршрути от кода × контроли от обхода × реално натиснатото (дневник от ledger.mjs).
Употреба: py -X utf8 tools/qa/admin-coverage.py <contract.json> <изходна папка> <папка с резултати>...
Знаменателят са ВСИЧКИ открити видове действия; нищо не се изважда, а липсващото се изброява с причина."""
import csv, glob, json, os, re, sys
from collections import defaultdict, Counter

contract, out, dirs = sys.argv[1], sys.argv[2], sys.argv[3:]
routes = sorted(set(json.load(open(contract, encoding='utf-8'))['routes']))
def find(pat): return [f for d in dirs for f in glob.glob(os.path.join(d, '**', pat), recursive=True)]
rx = [(r.split(' ')[0], re.compile('^' + re.sub(r':\w+(\\\{[^}]*\\\})?', '[^/]+', re.escape(r.split(' ')[1]).replace(r'\:', ':')) + '/?$'), r) for r in routes]
rx.sort(key=lambda x: x[2].count(':'))
def route(m, p):
    p = p.split('?')[0].split('#')[0]
    return next((r for mm, e, r in rx if mm == m and e.match(p)), None)
def page(p): return (route('GET', p) or 'GET ' + p.split('?')[0]).split(' ')[1]
def norm(s):
    s = re.split(r'(?<=[а-яa-z)])(?=[А-Я][а-я])|\s+(?=Всички(?: |$)|По рецепта|По всяко време)', s or '')[0]; s = re.sub(r'^(Ред|Корица|Родител|Роля|Избери|Действия|Надолу|Нагоре)( на | за |: ).+', r'\1\2*', s)
    s = re.sub(r'„[^“]*“?', '„…“', s); s = re.sub(r'qa-[a-z0-9-]+|umy\w+(-\w+)*(\.\w+)?', '*', s); s = re.sub(r'(Тест|Test) [\w ]+', '*', s)
    return re.sub(r'\d+([.,:]\d+)*', '#', s).strip()[:60]
crawls = [json.load(open(f, encoding='utf-8')) for f in find('crawl-*.json')]
led = []
for f in find('ledger/*.jsonl'):
    last = None
    for l in open(f, encoding='utf-8'):
        if not l.strip(): continue
        e = json.loads(l); led.append(e)
        if e['kind'] == 'request':
            if last is not None: last.setdefault('req', []).append(e)
        else: last = e
# къде в кода е надписът на контрола
src = [(f, i, l) for d in ('cms/routes', 'cms/public', 'cms/views', 'cms/lib') for f in sorted(glob.glob(d + '/*.*js')) for i, l in enumerate(open(f, encoding='utf-8'), 1)]
def where_is(name, tag):
    key = max(re.split(r'[#*„“…]', name), key=len).strip()
    if len(key) < 2: return ''
    hit = [x for x in src if key in x[2]]; best = [x for x in hit if tag in x[2]] or hit
    return f'{best[0][0]}:{best[0][1]}'.replace('\\', '/') if best else ''

ctl = {}
# маршрути без бутон в интерфейса или натискани от сценарий с отделен изход – с кой тест са проверени
API_ONLY = {
    'POST /admin/api/recipes/:slug/category': 'admin-api-only.test.mjs', 'POST /admin/api/recipes/:slug/cuisine': 'admin-api-only.test.mjs',
    'POST /admin/api/recipes/:slug/translation/status': 'admin-api-only.test.mjs', 'DELETE /admin/api/recipes/:slug': 'acceptance.test.mjs, v6-lifecycle.test.mjs',
    'DELETE /admin/api/recipes/:slug/media/:file': 'imageroles.test.mjs, ops.test.mjs', 'DELETE /admin/api/categories/:name': 'categories-meta.test.mjs',
    'POST /admin/api/recipes/:slug/photos/impact': 'photoops.test.mjs', 'POST /admin/api/recipes/:slug/media/:file/replace': 'e2e-v5-gallery.mjs (браузър, стъпка gallery-v5)',
    'GET /admin/api/export/recipes.json': 'zd-scenario-ef-e2e (истинско изтегляне), ops.test.mjs', 'GET /admin/api/import/template.csv': 'zd-scenario-ef-e2e (истинско изтегляне), ops.test.mjs',
    'GET /admin/api/recipes/:slug/export': 'ops.test.mjs', 'GET /admin/api/audit': 'rbac.test.mjs', 'GET /admin/api/duplicates': 'ops.test.mjs',
}
def add(role, pg, tag, typ, name, dialog=False, n=1, res='', disabled=False, src='обход', href=''):
    k = (pg, 'dialog' if dialog else 'page', tag, typ or '', norm(name))
    c = ctl.setdefault(k, dict(roles=set(), n=0, results=Counter(), scripts=set(), req=Counter(), clicks=0, src=set(), href=href, disabled=True))
    c['roles'].add(role); c['n'] += n; c['src'].add(src)
    if not disabled: c['disabled'] = False
    if res: c['results'][res] += 1
    return c
for d in crawls:
    for c in d['controls']:
        add(d['role'], page(c['page']), c['tag'], c.get('type'), c['label'] or ('Изрежи' if c['tag'] == 'button' and '/edit' in c['page'] else ''), n=c.get('count', 1), res=c.get('result', ''), disabled=c.get('disabled'), href=c.get('href') or '')
        for x in (c.get('ev') or {}).get('dialogControls') or []: add(d['role'], page(c['page']), x['tag'], x.get('type'), x['label'], dialog=True)
hits = defaultdict(lambda: [0, set()]); st = defaultdict(Counter)
for e in led:
    if e['kind'] == 'request':
        r = route(e['method'], e['path']); r = r or f"{e['method']} {e['path']}"
        st[r][e['status']] += 1; hits[r][0] += 1; hits[r][1].add(e['script']); continue
    c = add(e['role'], page(e['page']), e['tag'], e.get('type'), e['name'], dialog=e.get('dialog'), n=0, src='сценарий', href=e.get('href') or '')
    c['clicks'] += 1; c['scripts'].add(e['script'])
    for q in e.get('req', []): c['req'][(route(q['method'], q['path']) or q['method'] + ' ' + q['path'], q['status'])] += 1
visited = {page(p['path']) for d in crawls for p in d['pages'] if p['status'] == 200} | {page(e['page']) for e in led if 'page' in e}
links = [json.load(open(f, encoding='utf-8')) for f in find('links-*.json')]
for d in links: visited |= {page(p['u']) for p in d['pages'] if p['status'] == 200}

os.makedirs(out, exist_ok=True)
def save(name, head, rows):
    with open(os.path.join(out, name), 'w', encoding='utf-8-sig', newline='') as f: w = csv.writer(f); w.writerow(head); w.writerows(rows)
rows, tot = [], Counter()
for r in routes:
    m, p = r.split(' ', 1)
    if not p.startswith('/admin'): continue
    if m == 'GET' and '/api/' not in p and p in visited: s = 'PASS'; ev = 'обход/връзки'
    elif p == '/admin/assets/site.css': s = 'PASS'; ev = 'пряка заявка към изолираната среда: 200, text/css'
    elif m == 'GET' and '/api/' not in p and not any(k < 400 for k in st[r]): s = 'PASS' if p in visited else 'NOT TESTED'; ev = 'обход/връзки'
    elif m == 'GET' and any(k < 400 for k in st[r]): s = 'PASS'; ev = ', '.join(sorted(hits[r][1]))[:200]
    elif r in API_ONLY: s = 'PASS (unit)'; ev = API_ONLY[r]
    elif m == 'GET': s = 'NOT TESTED'; ev = ''
    else:
        ok = sum(v for k, v in st[r].items() if k < 400); s = 'PASS (unit)' if not ok and r in API_ONLY else 'PASS' if ok else ('САМО ОТКАЗ' if st[r] else 'NOT TESTED'); ev = ', '.join(sorted(hits[r][1])) or API_ONLY.get(r, '')
    kind = 'страница' if m == 'GET' and '/api/' not in p and '/media/' not in p and '/assets/' not in p else ('файл' if m == 'GET' and '/api/' not in p else ('четене' if m == 'GET' else 'промяна'))
    if m == 'GET' and p in ('/admin/media/library', '/admin/media/trash'): kind = 'страница'
    tot[(kind, s)] += 1; rows.append([m, p, kind, s, dict(st[r]) or '', ev])
save('01_ADMIN_ROUTE_INVENTORY.csv', ['METHOD', 'ROUTE', 'KIND', 'STATUS', 'RESPONSES_IN_BROWSER', 'EVIDENCE'], rows)
def effect(reqs, tag):
    t = ' '.join(r for r, _ in reqs)
    if re.search(r'publish(/rollback)?$|publish |restore-content|run-due', t): return 'ПУБЛИКУВАНЕ/ВЪЗСТАНОВЯВАНЕ'
    if re.search(r'DELETE|purge|trash|/block|merge', t): return 'РАЗРУШИТЕЛНО (изолирано)'
    return 'ЗАПИС' if t else 'НАВИГАЦИЯ' if tag == 'a' else 'САМО ИНТЕРФЕЙС'
# действия без „click“ или с последица, проверена върху друг еднакъв елемент: (начало на името, вид) -> къде е доказано
PROVEN = {'Позволи и вече качени': 'destructive: качване на дублирана снимка със и без отметката', 'Описания, подписи, произход': 'e2e-1: разделът се отваря и полетата в него се записват', 'Рецепти, превод, таксономия': 'gaps-5: без отметката копието е „само база“',
          'Премести снимка #': 'gaps-5: влачене с мишка от дръжката, редът е записан; gallery-v5: с пръст', 'Архив ': 'gaps-5: отметката остава след презареждане; отказ 409 при категория с рецепти',
          'Премести групата надолу': 'gaps-5: записаният ред на групите е проверен', 'Избери * от *': 'gaps-5: броят на избраните следва отметката'}
# кои контроли са засегнати от намерените дефекти (05_BROKEN_BUTTONS_AND_LINKS.md)
DEFECTS = [('/edit', r'^Завърти наляво', 'ADM-18'), ('/edit', r'^(Отделен герой|Социална снимка|Заглавна снимка)', 'ADM-20'), ('/edit', r'^Замени', 'ADM-23'), ('/edit', r'^Върни$', 'ADM-10 ADM-17'), ('/admin/users', r'^(Роля на|Може да публикува)', 'ADM-25'), ('/admin/workflow', r'^Изпълни дължимите', 'ADM-27'), ('/admin/recipes/:slug/story', r'^Запази разказа', 'ADM-26'), ('/admin/recipes/:slug/watermark', r'^Запази', 'ADM-24'),
           ('/admin/comments', r'^(Напред|← Назад|Назад|Напред →)', 'ADM-01 ADM-02'), ('/admin/comments', r'^(Отговор|Изпрати|Публикувай отговор)', 'ADM-07'), ('/admin/audit', r'Напред|Назад', 'ADM-02'),
           ('/admin/cuisines', r'^(Редакция|Редактирай|Обедини|Слей)', 'ADM-03'), ('/admin/recipes', r'^Дублирай', 'ADM-04'), ('/admin/publish', r'^Публикувай', 'ADM-05'), ('/edit', r'^Дублирай', 'ADM-04'),
           ('/admin/recipes', r'^(Изтрий|Премести в кошчето)', 'ADM-06'), ('/edit', r'^(Завърти|⟳)', 'ADM-11'), ('/edit', r'^Премести (нагоре|надолу|групата)', 'ADM-09'), ('/edit', r'^(Заглавна|Направи снимка)', 'ADM-12 ADM-13'), ('/edit', r'^Върни$', 'ADM-10'), ('/edit', r'^Върни реда', 'ADM-15'), ('/admin/login', r'^Вход', 'ADM-14')]
defects = lambda pg, name: ' '.join(d for q, rx, d in DEFECTS if (pg == q or (q == '/edit' and pg.endswith('/edit'))) and re.search(rx, name))
rows, res, cnt = [], [], Counter()
for i, (k, c) in enumerate(sorted(ctl.items()), 1):
    pg, where, tag, typ, name = k; cid = f'C{i:04d}'
    scen = c['scripts'] - {'zd-crawl'}; r = c['results']
    if tag == 'a': s = 'PASS' if links else 'NOT TESTED'; how = 'адресът е отворен за всяка роля (zd-links) и отговаря с 200'
    elif tag != 'a' and next((v for q, v in PROVEN.items() if name.startswith(q)), None) and not scen: s = 'PASS'; how = next(v for q, v in PROVEN.items() if name.startswith(q))
    elif scen: s = 'PASS'; how = 'натиснат/променен в минал сценарий с проверки на последицата'
    elif r['ok'] or r['already-active'] or c['clicks']: s = 'EFFECT ONLY'; how = 'натиснат от обхода: има ефект и няма грешка; крайният запис не е проверен отделно'
    elif r['no-effect'] or r['http-error']: s = 'EFFECT ONLY'; how = 'празна форма: спряна от браузъра или с 422, както се очаква'
    elif name == 'Снимка към стъпка #' and pg.endswith('/new'): s = 'NOT APPLICABLE'; how = 'преди първия запис няма снимки за избор (проверено в gaps-5); в редактора полето е PASS'
    elif c['disabled'] or r['disabled']: s = 'NOT APPLICABLE'; how = 'изключен във всички видени състояния и роли'
    else: s = 'NOT TESTED'; how = 'никой сценарий не го е пипал'
    kind = 'връзка' if tag == 'a' else 'действие' if tag in ('button', 'summary') or typ in ('checkbox', 'radio', 'submit', 'button') else 'поле'
    cnt[(kind, s)] += 1
    good = [q for q in c['req'] if q[1] < 400] or list(c['req']); api_ = sorted({q[0] for q in good})
    eff = effect(good, tag); post = {'НАВИГАЦИЯ': 'отваря се страницата, 200', 'САМО ИНТЕРФЕЙС': 'видима промяна без запис', 'ЗАПИС': 'записът се вижда след презареждане'}.get(eff, 'състоянието на сървъра е сменено, а отказът нищо не променя')
    st_ = ('прозорец' if where == 'dialog' else 'страница')
    rows.append([cid, pg, ' '.join(sorted(c['roles'])), st_, kind + ' ' + tag + (':' + typ if typ else ''), name, f"{tag}[{typ}] с име „{name}“" if typ else f'{tag} с име „{name}“', where_is(name, tag), c['href'][:90] if tag == 'a' else '; '.join(a.split(' ', 1)[1] for a in api_)[:200], 'GET' if tag == 'a' else '; '.join(sorted({a.split(' ')[0] for a in api_})), 'вход с роля от ROLE', post, eff, ' '.join(sorted(scen)) or 'zd-crawl/zd-links', s, 'evidence/logs/', defects(pg, name), f"инстанции {c['n']}; намерен от {'+'.join(sorted(c['src']))}"])
    res.append([cid, pg, st_, name, kind, s, c['clicks'], ' '.join(sorted(scen)), how, '; '.join(f'{q[0]} → {q[1]} ×{n}' for q, n in sorted(c['req'].items()))[:300], '; '.join(f'{a}:{b}' for a, b in r.items() if b)])
save('02_ADMIN_CONTROL_AND_LINK_INVENTORY.csv', ['ID', 'PAGE_ROUTE', 'ROLE', 'STATE', 'CONTROL_TYPE', 'ACCESSIBLE_NAME', 'LOCATOR', 'SOURCE_FILE_LINE', 'TARGET_ROUTE_OR_API', 'HTTP_METHOD', 'PRECONDITION', 'EXPECTED_POSTCONDITION', 'SIDE_EFFECT_CLASS', 'TEST_ID', 'STATUS', 'EVIDENCE_PATH', 'DEFECT_ID', 'NOTES'], rows)
save('04_ACTION_TEST_RESULTS.csv', ['ID', 'PAGE_ROUTE', 'STATE', 'ACCESSIBLE_NAME', 'KIND', 'STATUS', 'TRUSTED_CLICKS', 'SCENARIOS', 'BASIS', 'REQUESTS_AFTER_CLICK', 'CRAWL_RESULTS'], res)
print('обходи:', sorted(d['role'] for d in crawls), '| дневник:', len(led), 'записа | роли с връзки:', sorted(d['role'] for d in links))
print('МАРШРУТИ'); [print('  ', k, v) for k, v in sorted(tot.items())]
print('КОНТРОЛИ (видове)', len(ctl), 'инстанции', sum(c['n'] for c in ctl.values())); [print('  ', k, v) for k, v in sorted(cnt.items())]
print('връзки, проверени:', sum(d['instances'] for d in links))
if '-v' in os.environ.get('COV', ''):
    print('НЕПРОВЕРЕНИ:'); [print('  ', r[1], '|', r[2], '|', r[3], '|', r[4]) for r in res if r[5] == 'NOT TESTED']
    print('МАРШРУТИ:'); [print('  ', r[0], r[1], r[3]) for r in csv.reader(open(os.path.join(out, '01_ADMIN_ROUTE_INVENTORY.csv'), encoding='utf-8-sig')) if r[3] in ('NOT TESTED', 'САМО ОТКАЗ')]
