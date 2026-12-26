// Текущите условия на страницата за търсене – за „Изненадай ме“ на същата страница
import type { Parsed } from '../lib/search/parse';
import type { Manual } from '../lib/search/match';
export const searchState: { parsed?: Parsed; manual: Manual } = { manual: {} };
