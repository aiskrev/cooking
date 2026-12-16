// Администратор на личните данни – единственото място с тези данни; ползва се от „Политика за поверителност“ и „Политика за бисквитките“.
// Стойностите са публикуваните от собственика на ai-commercestudio.com. Сменят се само по негово изрично желание.
import type { Text } from './consent/types.ts';

export const controller: { name: Text; uic: string; address: Text; email: string } = {
  name: { bg: '„ИСКРЕВ КОНСУЛТИНГ“ ЕООД', en: '“ISKREV CONSULTING” Ltd.' },
  uic: '207509557',
  address: {
    bg: 'България, гр. София 1715, р-н Младост, жк Младост 4, бл. 457, вх. 1, ет. 13, ап. 75',
    en: 'bl. 457, entr. 1, fl. 13, apt. 75, Mladost 4 housing estate, Mladost district, 1715 Sofia, Bulgaria',
  },
  email: 'contact@ai-commercestudio.com',
};
