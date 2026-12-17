// Алергени по съставки и заявки „без …“: node --test tests/allergens.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { ingredientNames, parseWithout, possibleAllergens, sureAllergens } from '../src/lib/allergens.mjs';

const G = 'Глутен', M = 'Мляко и млечни продукти';
const sure = (bg, en = '') => [...sureAllergens([bg], [en]).keys()].sort();

test('съставката е алергенът', () => {
  for (const [bg, en, want] of [['пшенично брашно', 'plain flour', [G]], ['цели омара', 'whole lobsters', ['Ракообразни']], ['рибен сос', 'fish sauce', ['Риба']], ['печени фъстъци', 'roasted peanuts', ['Фъстъци']],
    ['сърцевидки', 'cockles', ['Мекотели']], ['бял хляб', '', [G]], ['овче сирене', '', [M]], ['яйчени нудли', 'egg noodles', [G, 'Яйца'].sort()], ['масло или неутрално олио', 'butter or neutral oil', [M]], ['лешници', 'hazelnuts', ['Ядки']]]) assert.deepEqual(sure(bg, en), want, bg);
});
test('прилича на алерген, но не е', () => {
  for (const [bg, en] of [['брашнести картофи', 'floury potatoes'], ['телешки тимусни жлези', 'veal sweetbreads'], ['кокосово мляко', 'coconut milk'], ['неутрално масло за пържене', 'neutral frying oil'], ['индийско орехче', 'nutmeg'], ['кедрови ядки', 'pine nuts'],
    ['оризови фиде', 'rice noodles'], ['телешко (контрафиле или рибай)', 'beef (sirloin or ribeye)'], ['миди без корал', 'x'.repeat(1)], ['елда', 'buckwheat'], ['царевично брашно', 'cornflour'], ['омарови гъби', 'lobster mushrooms']]) assert.deepEqual(sure(bg, en).filter((a) => a !== 'Мекотели'), [], bg);
  assert.deepEqual(sure('шамфъстък', 'pistachios'), ['Ядки']);
});
test('при търсене се скрива и това, което зависи от марката', () => {
  assert.ok(possibleAllergens([], ['соев сос'], ['soy sauce']).includes(G)); assert.ok(!sure('соев сос', 'soy sauce').includes(G));
  assert.deepEqual(possibleAllergens(['Риба'], ['сол'], ['salt']), ['Риба']);
  assert.deepEqual(ingredientNames([{ items: ['сол', { name: 'масло', note: 'меко' }] }]), ['сол', 'масло (меко)']);
});
test('заявки „без …“', () => {
  for (const [q, rest, w] of [['без глутен', '', [G]], ['Торта БЕЗ ГЛУТЕН', 'Торта', [G]], ['супа без глутен и мляко', 'супа', [G, M]], ['без глутен, без яйца', '', [G, 'Яйца']], ['десерт без лактоза', 'десерт', [M]], ['gluten-free cake', 'cake', [G]], ['gluten free', '', [G]],
    ['soup without milk or eggs', 'soup', [M, 'Яйца']], ['no shellfish pasta', 'pasta', ['Ракообразни']], ['без ядки', '', ['Ядки', 'Фъстъци']], ['хляб без глутен без мляко', 'хляб', [G, M]],
    ['телешко', 'телешко', []], ['без месо', 'без месо', []], ['хляб без месене', 'хляб без месене', []], ['без рибай', 'без рибай', []], ['', '', []]]) {
    const r = parseWithout(q); assert.equal(r.rest, rest, q); assert.deepEqual([...r.without].sort(), [...w].sort(), q);
  }
});
