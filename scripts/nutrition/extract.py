# -*- coding: utf-8 -*-
"""Възпроизвежда src/lib/nutrition/foods.json от свалените набори на USDA FoodData Central.

    py -I scripts/nutrition/extract.py <папка с наборите> [--check]

Папката съдържа usda-sr-legacy/*.zip и usda-foundation/*.zip (наборите не влизат в Git).
Чете само JSON от архивите; нищо не се разархивира на диска и нищо от тях не се изпълнява.
Взимат се само записите, посочени в src/lib/nutrition/map.json. --check: сравнява, без да пише.
"""
import hashlib, io, json, os, sys, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA = os.path.join(ROOT, 'src', 'lib', 'nutrition')
SETS = [  # папка, ключ в JSON, име, издание, дата на изтегляне
    ('usda-sr-legacy', 'SRLegacyFoods', 'USDA FoodData Central – SR Legacy', '2018-04', 'SR'),
    ('usda-foundation', 'FoundationFoods', 'USDA FoodData Central – Foundation Foods', '2026-04-30', 'F'),
]
RETRIEVED = '2026-12-26'
# kcal, белтъчини, въглехидрати (по разлика, с фибрите), мазнини, фибри, натрий – номера на хранителните вещества в FDC и мерна единица
NUTRIENTS = [(('208', '958', '957'), 'kcal'), (('203',), 'g'), (('205',), 'g'), (('204',), 'g'), (('291',), 'g'), (('307',), 'mg')]


def pick(food, numbers, unit):
    for number in numbers:
        for x in food.get('foodNutrients', []):
            n = x.get('nutrient') or {}
            if n.get('number') == number and n.get('unitName') == unit and isinstance(x.get('amount'), (int, float)):
                return x['amount']
    return None  # липсва – никога 0


def portions(food):
    out = {}
    for p in food.get('foodPortions', []):
        grams, amount = p.get('gramWeight'), p.get('amount') or p.get('value')
        name = (p.get('modifier') or (p.get('measureUnit') or {}).get('name') or '').strip()
        if grams and amount and name and name not in out:
            out[name] = round(grams / amount, 3)
    return out


def main(argv):
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    if not argv or argv[0].startswith('-'):
        raise SystemExit(__doc__)
    base, check = argv[0], '--check' in argv
    with io.open(os.path.join(DATA, 'map.json'), encoding='utf-8') as f:
        wanted = {x['fdc'] for x in json.load(f)['foods']}
    foods, sources = {}, []
    for folder, key, name, version, short in SETS:
        d = os.path.join(base, folder)
        zips = sorted(x for x in os.listdir(d) if x.lower().endswith('.zip'))
        if len(zips) != 1:
            raise SystemExit('Очаква се точно един архив в ' + d)
        path = os.path.join(d, zips[0])
        with open(path, 'rb') as f:
            digest = hashlib.sha256(f.read()).hexdigest()
        sources.append({'id': short, 'name': name, 'version': version, 'file': zips[0], 'sha256': digest, 'retrieved': RETRIEVED,
                        'license': 'CC0 1.0 (public domain)', 'url': 'https://fdc.nal.usda.gov/'})
        with zipfile.ZipFile(path) as z:
            for member in z.namelist():
                if not member.lower().endswith('.json'):
                    continue
                for food in json.loads(z.read(member).decode('utf-8-sig')).get(key, []):
                    if not food or food.get('fdcId') not in wanted:
                        continue
                    foods[food['fdcId']] = {'d': food.get('description'), 's': short,
                                            'n': [pick(food, nums, unit) for nums, unit in NUTRIENTS], 'p': portions(food)}
    missing = sorted(wanted - set(foods))
    if missing:
        raise SystemExit('Липсват в наборите: ' + ', '.join(map(str, missing)))
    lines = ['  "%d": %s' % (i, json.dumps(foods[i], ensure_ascii=False)) for i in sorted(foods)]
    text = ('{\n "about": "Извадка от USDA FoodData Central за продуктите в map.json. Стойности на 100 г: [kcal, белтъчини г, въглехидрати г, мазнини г, фибри г, натрий мг]; '
            'null – няма данни. p – грамове за една мярка. Не се редактира на ръка: scripts/nutrition/extract.py.",\n'
            ' "sources": ' + json.dumps(sources, ensure_ascii=False) + ',\n "foods": {\n' + ',\n'.join(lines) + '\n }\n}\n')
    out = os.path.join(DATA, 'foods.json')
    if check:
        with io.open(out, encoding='utf-8') as f:
            same = f.read().replace('\r\n', '\n') == text
        print('foods.json съвпада с наборите' if same else 'foods.json се различава от наборите')
        return 0 if same else 1
    with io.open(out, 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)
    print('foods.json: %d записа' % len(foods))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
