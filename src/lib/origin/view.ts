// Всичко, което страницата на рецептата показва за произхода ѝ – събрано на едно място, за да няма повторение по страницата.
import type { Photo, Recipe } from '../recipes';
import { splitContext, splitTips, trialMarks, trialState, type TrialState } from './index';
import { readOrigin } from './read';

export interface OriginView {
  tips: string[];                                  // съветите без бележките за снимките
  note?: string;                                   // остатъкът от „context“ – остава в края на страницата
  origin: string[]; sourced: boolean;              // откъде е рецептата (публичният редакторски текст)
  photoNotes: string[];                            // общи сведения за снимките, когато няма бележка „илюстративни“
  diffs: { text: string; photo?: Photo }[];        // „кадърът показва друго“
  trial: TrialState;
  edited: Date; everEdited: boolean;               // последна съдържателна редакция – от рецептата, никога денят на сглобяване
}
export function originView(recipe: Recipe, photos: ReadonlyMap<string, Photo>): OriginView {
  const { bg, data: d } = recipe, own = readOrigin(), ctx = splitContext(d.context, bg.context), tips = splitTips(d.tips, bg.tips);
  const noted = (own.photos[recipe.id] ?? []).filter((n) => photos.has(n.file)).map((n) => ({ text: n[recipe.locale], photo: photos.get(n.file) }));
  return {
    tips: tips.tips, note: ctx.rest.join(' ') || undefined, origin: ctx.origin, sourced: ctx.sourced,
    photoNotes: bg.illustrative ? [] : ctx.photos,
    diffs: [...noted, ...[...tips.diffs, ...ctx.diffs].map((text) => ({ text }))],
    trial: trialState(own.trials[recipe.id], trialMarks(bg)),
    edited: bg.updated ?? bg.date, everEdited: !!bg.updated && bg.updated.valueOf() !== bg.date.valueOf(),
  };
}
