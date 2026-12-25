import { useEffect, useState } from 'react';
import { TextInput } from 'react-native';
import { Btn, Sheet } from '../ui/kit';
import { radius, useUi } from '../ui/theme';

export function NameSheet({ open, onClose, title, label, value = '', onSave, numeric }: { open: boolean; onClose: () => void; title: string; label: string; value?: string; onSave: (v: string) => void; numeric?: boolean }) {
  const { c, t } = useUi();
  const [text, setText] = useState(value);
  useEffect(() => { if (open) setText(value); }, [open, value]);
  const save = () => { if (text.trim()) { onSave(text.trim()); onClose(); } };
  return (
    <Sheet top open={open} onClose={onClose} title={title}>
      <TextInput testID="name-input" value={text} onChangeText={setText} autoFocus keyboardType={numeric ? 'number-pad' : 'default'} maxLength={numeric ? 4 : 200} accessibilityLabel={label} placeholder={label} placeholderTextColor={c.muted} onSubmitEditing={save} style={{ minHeight: 52, borderWidth: 1, borderColor: c.line, borderRadius: radius, backgroundColor: c.surface, color: c.text, fontSize: 17, paddingHorizontal: 14 }} />
      <Btn testID="name-save" kind="primary" label={t('common.save')} disabled={!text.trim()} onPress={save} />
    </Sheet>
  );
}
