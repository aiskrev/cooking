// „Дати и бележки“ (F19): отделните готвения. Отваря се от „Сготвени“, когато историята се синхронизира или вече има бележка.
import { useState } from 'react';
import { Alert, FlatList, TextInput, View } from 'react-native';
import { NOTE_MAX, type Cooking } from '../src/core/personal';
import { summary } from '../src/data/catalog';
import { deleteCooking, resolveCopy, saveNote, useCookings } from '../src/data/library';
import { useCopies } from '../src/data/profile';
import { Bar, Btn, Empty, IconBtn, Notice, Sheet, snack, Txt, useSides } from '../src/ui/kit';
import { goBack } from '../src/ui/navigate';
import { radius, space, useUi } from '../src/ui/theme';

const day = (iso: string) => iso.split('-').reverse().join('.');
export default function NotesScreen() {
  const { c, t, locale } = useUi();
  const sides = useSides(space.m);
  const list = useCookings(), copies = useCopies();
  const [open, setOpen] = useState<Cooking | null>(null);
  const name = (recipe: string, titles: Record<string, string> = {}) => summary(locale, recipe)?.title ?? titles[locale] ?? titles.bg ?? titles.en ?? t('notes.gone');
  const remove = (x: Cooking) => Alert.alert(t('notes.delete'), t('notes.deleteAsk', { name: name(x.recipe, x.titles), date: day(x.date) }), [{ text: t('common.cancel'), style: 'cancel' }, { text: t('settings.delete'), style: 'destructive', onPress: () => deleteCooking(x.id) }]);
  const others = Object.entries(copies).map(([id, x]) => {
    const alive = list.some((k) => k.id === x.entry), title = name(x.recipe, list.find((k) => k.id === x.entry)?.titles);
    return (
      <Notice key={id} text={t(alive ? 'notes.copy' : 'notes.copyGone', { name: title })}>
        <Txt testID="note-copy" selectable>{[x.note, x.changes].filter(Boolean).join('\n')}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 8 }}>
          {alive ? <Btn testID="copy-join" label={t('notes.copyJoin')} onPress={() => { if (!resolveCopy(id, true)) snack(t('notes.copyLong')); }} /> : null}
          <Btn testID="copy-drop" kind="plain" label={t('notes.copyDrop')} onPress={() => resolveCopy(id, false)} />
        </View>
      </Notice>
    );
  });
  return (
    <View style={{ flex: 1 }}>
      <Bar title={t('notes.title')} left={<IconBtn icon="back" label={t('common.back')} onPress={goBack} testID="back" />} />
      <FlatList testID="notes-screen" data={list} keyExtractor={(x) => x.id} contentContainerStyle={{ ...sides, paddingVertical: space.m, gap: space.m }} ListHeaderComponent={others.length ? <View style={{ gap: space.m }}>{others}</View> : undefined} ListEmptyComponent={<Empty text={t('notes.empty')} />}
        renderItem={({ item: x }) => { const title = name(x.recipe, x.titles); return (
          <View style={{ borderBottomWidth: 1, borderColor: c.line, paddingBottom: 12, gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1 }}><Txt>{title}</Txt><Txt v="small" color={c.muted}>{day(x.date)}{x.servings ? `, ${t(x.servings === 1 ? 'recipe.servings.one' : 'recipe.servings.many', { n: x.servings })}` : ''}</Txt></View>
              <IconBtn testID="note-edit" icon="edit" label={t('notes.edit', { name: title })} onPress={() => setOpen(x)} />
              <IconBtn testID="note-delete" icon="trash" color={c.muted} label={`${t('notes.delete')}: ${title}, ${day(x.date)}`} onPress={() => remove(x)} />
            </View>
            {x.note ? <Txt testID="note-text" selectable>{x.note}</Txt> : null}
            {x.changes ? <><Txt v="small" color={c.copper}>{t('notes.changes')}</Txt><Txt selectable>{x.changes}</Txt></> : null}
          </View>
        ); }} />
      {open ? <Edit key={open.id} x={open} title={t('notes.edit', { name: name(open.recipe, open.titles) })} onClose={() => setOpen(null)} /> : null}
    </View>
  );
}
function Edit({ x, title, onClose }: { x: Cooking; title: string; onClose: () => void }) {
  const { c, t } = useUi();
  const [note, setNote] = useState(x.note), [changes, setChanges] = useState(x.changes);
  const field = (id: string, label: string, value: string, set: (v: string) => void) => <View style={{ gap: 4 }}><Txt v="small" color={c.muted}>{label}</Txt><TextInput testID={id} multiline value={value} onChangeText={set} maxLength={NOTE_MAX} accessibilityLabel={label} style={{ minHeight: 84, textAlignVertical: 'top', borderWidth: 1, borderColor: c.line, borderRadius: radius, backgroundColor: c.surface, color: c.text, fontSize: 17, padding: 12 }} /></View>;
  return (
    <Sheet top open onClose={onClose} title={title}>
      {field('note-input', t('notes.note'), note, setNote)}
      {field('changes-input', t('notes.changes'), changes, setChanges)}
      <Btn testID="note-save" kind="primary" label={t('common.save')} onPress={() => { saveNote(x.id, note, changes); onClose(); }} />
    </Sheet>
  );
}
