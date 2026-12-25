import { Pressable, View } from 'react-native';
import type { Detail } from '../core/contract';
import { ingredientLine } from '../shared/quantities';
import { Btn, Icon, IconBtn, Txt } from '../ui/kit';
import { count } from '../ui/strings';
import { useUi } from '../ui/theme';

export function Servings({ detail, value, onChange }: { detail: Detail; value: number; onChange: (n: number) => void }) {
  const { c, t } = useUi();
  if (!detail.ingredients.some((g) => g.items.some((i) => i.s))) return <Txt>{count(t, 'recipe.servings', detail.servings)}</Txt>;
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
        <IconBtn testID="less" icon="minus" label={t('recipe.less')} onPress={() => onChange(Math.max(1, value - 1))} />
        <Txt testID="servings" accessibilityLiveRegion="polite" style={{ minWidth: 92, textAlign: 'center' }}>{count(t, 'recipe.servings', value)}</Txt>
        <IconBtn testID="more" icon="plus" label={t('recipe.more')} onPress={() => onChange(Math.min(99, value + 1))} />
        {value !== detail.servings ? <Btn testID="original" kind="plain" label={`${t('recipe.original')}: ${detail.servings}`} onPress={() => onChange(detail.servings)} /> : null}
      </View>
      {value !== detail.servings ? <Txt v="small" color={c.muted}>{t('recipe.scaleNote')}</Txt> : null}
    </View>
  );
}
export function Ingredients({ detail, servings, ticked, onTick }: { detail: Detail; servings: number; ticked?: number[]; onTick?: (i: number) => void }) {
  const { c } = useUi();
  let at = -1;
  return (
    <View style={{ gap: 14 }}>{detail.ingredients.map((g, gi) => (
      <View key={gi}>{g.title ? <Txt v="small" color={c.copper}>{g.title}</Txt> : null}{g.items.map((i) => {
        const n = ++at; const on = ticked?.includes(n) ?? false;
        const text = ingredientLine(detail.locale, i, servings / detail.servings);
        if (!onTick) return <View key={n} style={{ borderBottomWidth: 1, borderColor: c.line, paddingVertical: 10 }}><Txt>{text}</Txt></View>;
        return (
          <Pressable key={n} testID={`tick-${n}`} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={text} onPress={() => onTick(n)} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 50, borderBottomWidth: 1, borderColor: c.line, paddingVertical: 8 }}>
            <View style={{ width: 24, height: 24, borderRadius: 4, borderWidth: 2, borderColor: on ? c.accent : c.muted, backgroundColor: on ? c.accent : 'transparent' }}>{on ? <Icon name="check" size={20} color={c.onAccent} /> : null}</View>
            <Txt style={[{ flex: 1 }, on && { textDecorationLine: 'line-through' }]} color={on ? c.muted : c.text}>{text}</Txt>
          </Pressable>
        );
      })}</View>
    ))}</View>
  );
}
