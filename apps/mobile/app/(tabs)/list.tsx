import { useState } from 'react';
import { Alert, Keyboard, Pressable, ScrollView, Share, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NameSheet } from '../../src/features/name-sheet';
import { asText, type Row as ListRow } from '../../src/core/shopping';
import { summary } from '../../src/data/catalog';
import { addManual, clearList, editRow, removeBatch, removeChecked, removeRow, toggleChecked, useShopping } from '../../src/data/library';
import { openRecipe } from '../../src/ui/cards';
import { Btn, Empty, Icon, IconBtn, snack, Txt } from '../../src/ui/kit';
import { count } from '../../src/ui/strings';
import { radius, space, useUi } from '../../src/ui/theme';

export default function ListScreen() {
  const { c, t, locale } = useUi();
  const { top, left, right } = useSafeAreaInsets();
  const { batches, rows, checked } = useShopping(locale);
  const [text, setText] = useState(''); const [edit, setEdit] = useState<ListRow | null>(null);
  const undo = (back: () => void) => snack(t('list.removed'), { label: t('list.undo'), run: back });
  const add = () => { addManual(text); setText(''); };
  const bought = rows.filter((r) => checked.has(r.key));
  const share = async () => { try { await Share.share({ message: asText(t('list.title'), rows, checked) }); } catch { snack(t('common.error')); } };
  return (
    <ScrollView testID="list" keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: top + 8, paddingBottom: 32, paddingLeft: left, paddingRight: right, gap: space.m }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: space.m }}><Txt v="h1" style={{ flex: 1 }}>{t('list.title')}</Txt>{rows.length ? <IconBtn testID="list-share" icon="share" label={t('list.share')} onPress={share} /> : null}</View>
      <View style={{ marginHorizontal: space.m, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: c.line, borderRadius: radius, backgroundColor: c.surface }}>
        <TextInput testID="list-input" value={text} onChangeText={setText} onSubmitEditing={add} submitBehavior="submit" placeholder={t('list.add')} placeholderTextColor={c.muted} accessibilityLabel={t('list.add')} style={{ flex: 1, minHeight: 50, paddingHorizontal: 14, fontSize: 17, color: c.text }} />
        <IconBtn testID="list-add" icon="plus" label={t('list.add')} onPress={add} />
      </View>
      {rows.length ? <View>{rows.map((r) => {
        const on = checked.has(r.key);
        return (
          <View key={r.key} style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: c.line }}>
            <Pressable testID={`item-${r.text}`} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={r.text} onPress={() => toggleChecked(r.key)} style={{ flex: 1, flexDirection: 'row', gap: 12, minHeight: 56, alignItems: 'center', paddingVertical: 8, paddingLeft: space.m }}>
              <View style={{ width: 26, height: 26, borderRadius: 4, borderWidth: 2, borderColor: on ? c.accent : c.muted, backgroundColor: on ? c.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on ? <Icon name="check" size={18} color={c.onAccent} /> : null}</View>
              <View style={{ flex: 1 }}><Txt color={on ? c.muted : c.text} style={on ? { textDecorationLine: 'line-through' } : undefined}>{r.text}</Txt>{r.sources.length ? <Txt v="small" color={c.muted}>{t('list.from', { list: r.sources.map((s) => s.title).join(', ') })}</Txt> : null}</View>
            </Pressable>
            <IconBtn icon="edit" color={c.muted} label={`${t('list.edit')}: ${r.text}`} onPress={() => { Keyboard.dismiss(); setEdit(r); }} />
            <IconBtn icon="close" color={c.muted} label={`${t('timer.cancel')}: ${r.text}`} onPress={() => undo(removeRow(r.key))} />
          </View>
        );
      })}</View> : <Empty text={t('list.empty')} />}
      {batches.length ? <View style={{ gap: 4 }}><Txt v="h2" style={{ paddingHorizontal: space.m }}>{t('list.recipes')}</Txt>{batches.map((b) => {
        const title = b.titles[locale] ?? b.titles.bg ?? b.titles.en ?? b.recipeId;
        return (
          <View key={b.id} style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: c.line }}>
            <Pressable accessibilityRole="link" accessibilityLabel={title} disabled={!summary(locale, b.recipeId)} onPress={() => openRecipe(b.recipeId)} style={{ flex: 1, minHeight: 56, justifyContent: 'center', padding: space.m, paddingVertical: 8 }}><Txt>{title}</Txt><Txt v="small" color={c.muted}>{count(t, 'recipe.servings', b.servings)}{b.portions > 1 ? ` ${t('list.times', { n: b.portions })}` : ''}</Txt></Pressable>
            <IconBtn testID={`batch-remove-${b.recipeId}`} icon="trash" color={c.muted} label={`${t('timer.cancel')}: ${title}`} onPress={() => undo(removeBatch(b.id))} />
          </View>
        );
      })}</View> : null}
      {rows.length ? <View style={{ paddingHorizontal: space.m, gap: 8 }}>
        {bought.length ? <Btn testID="list-bought" label={t('list.removeChecked')} icon="check" onPress={() => undo(removeChecked(bought.map((r) => r.key)))} /> : null}
        <Btn testID="list-clear" kind="plain" label={t('list.clear')} icon="trash" onPress={() => Alert.alert(t('list.clear'), t('list.clearAsk'), [{ text: t('common.cancel'), style: 'cancel' }, { text: t('list.clear'), style: 'destructive', onPress: () => undo(clearList()) }])} />
      </View> : null}
      <NameSheet open={!!edit} onClose={() => setEdit(null)} title={t('list.edit')} label={t('list.edit')} value={edit?.text} onSave={(v) => edit && editRow(edit.key, v)} />
    </ScrollView>
  );
}
