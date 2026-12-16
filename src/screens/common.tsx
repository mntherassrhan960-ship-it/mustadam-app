import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors } from '../theme/colors';
export function Screen({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>{title}</Text>
      {children}
    </ScrollView>
  );
}
export function Card({ title, body }: { title: string; body: string }) {
  return (<View style={styles.card}><Text style={styles.cardTitle}>{title}</Text><Text style={styles.cardBody}>{body}</Text></View>);
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.beige },
  content: { padding: 16, gap: 12 },
  title: { fontSize: 26, fontWeight: '700', color: colors.greenDark, textAlign: 'right' },
  card: { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: 14, padding: 14 },
  cardTitle: { fontSize: 17, fontWeight: '700', color: colors.ink, textAlign: 'right', marginBottom: 6 },
  cardBody: { fontSize: 15, lineHeight: 23, color: colors.muted, textAlign: 'right' },

  btn: { backgroundColor: colors.green, borderRadius: 10, padding: 12, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  chips: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: colors.border, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12, backgroundColor: colors.card },
  chipOn: { backgroundColor: colors.green },
  chipText: { color: colors.ink }, chipTextOn: { color: '#fff', fontWeight: '700' },
  fieldLabel: { textAlign: 'right', color: colors.muted, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 10,
    textAlign: 'right', backgroundColor: colors.card, color: colors.ink, marginBottom: 10 },
});
export function Btn({ label, onPress }: { label: string; onPress: () => void }) {
  return (<Pressable onPress={onPress} style={styles.btn}>
    <Text style={styles.btnText}>{label}</Text></Pressable>);
}
export function Chips({ options, value, onChange }: {
  options: { key: string; label: string }[]; value: string; onChange: (k: string) => void }) {
  return (<View style={styles.chips}>{options.map(o => (
    <Pressable key={o.key} onPress={() => onChange(o.key)}
      style={[styles.chip, value === o.key && styles.chipOn]}>
      <Text style={value === o.key ? styles.chipTextOn : styles.chipText}>{o.label}</Text>
    </Pressable>))}</View>);
}
export function Field({ label, value, onChange, numeric }: {
  label: string; value: string; onChange: (v: string) => void; numeric?: boolean }) {
  return (<View><Text style={styles.fieldLabel}>{label}</Text>
    <TextInput value={value} onChangeText={onChange} keyboardType={numeric ? 'numeric' : 'default'}
      style={styles.input} placeholderTextColor={colors.muted} /></View>);
}
