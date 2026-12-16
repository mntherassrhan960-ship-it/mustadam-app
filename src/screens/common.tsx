import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, font, radius, shadow, shadowSm, space } from '../theme/colors';
import { Sprout } from 'lucide-react-native';

export function Reveal({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 520, delay, useNativeDriver: true }).start(); }, [v, delay]);
  return <Animated.View style={{ gap: 14, opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }}>{children}</Animated.View>;
}
export function PressScale({ children, onPress, style }: any) {
  return <Pressable onPress={onPress} style={({ pressed }) => [style, pressed && { transform: [{ scale: 0.972 }], opacity: 0.94 }]}>{children}</Pressable>;
}
export function Screen({ title, subtitle, children, header }: {
  title?: string; subtitle?: string; children?: React.ReactNode; header?: React.ReactNode;
}) {
  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      {header}
      {!!title && <View style={s.head}><Text style={s.title}>{title}</Text>
        {!!subtitle && <Text style={s.subtitle}>{subtitle}</Text>}</View>}
      <Reveal>{children}</Reveal><View style={{ height: 8 }} />
    </ScrollView>
  );
}
export function Card({ title, body, children, tone }: {
  title?: string; body?: string; children?: React.ReactNode; tone?: 'warn' | 'danger' | 'soft';
}) {
  return (<View style={[s.card, tone === 'warn' && s.cardWarn, tone === 'danger' && s.cardDanger, tone === 'soft' && s.cardSoft]}>
    {!!title && <Text style={s.cardTitle}>{title}</Text>}
    {!!body && <Text style={s.cardBody}>{body}</Text>}{children}</View>);
}
export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (<View style={s.sectionRow}><Text style={s.sectionTitle}>{title}</Text>
    {!!action && <Pressable onPress={onAction} hitSlop={8}><Text style={s.sectionAction}>{action} ‹</Text></Pressable>}</View>);
}
export function Badge({ label, tone = 'soft' }: { label: string; tone?: 'soft' | 'warn' | 'danger' | 'gold' | 'dark' }) {
  return (<View style={[s.badge, tone === 'warn' && s.badgeWarn, tone === 'danger' && s.badgeDanger,
    tone === 'gold' && s.badgeGold, tone === 'dark' && s.badgeDark]}>
    <Text style={[s.badgeText, tone === 'dark' && { color: '#fff' }]}>{label}</Text></View>);
}
export function Btn({ label, onPress, variant = 'primary' }: {
  label: string; onPress: () => void; variant?: 'primary' | 'ghost' | 'soft';
}) {
  return (<Pressable onPress={onPress} style={({ pressed }) => [s.btn,
    variant === 'ghost' && s.btnGhost, variant === 'soft' && s.btnSoft, pressed && { opacity: 0.85 }]}>
    <Text style={[s.btnText, variant !== 'primary' && s.btnTextAlt]}>{label}</Text></Pressable>);
}
export function Chips({ options, value, onChange }: {
  options: { key: string; label: string }[]; value: string; onChange: (k: string) => void;
}) {
  return (<View style={s.chips}>{options.map(o => (
    <Pressable key={o.key} onPress={() => onChange(o.key)}
      style={({ pressed }) => [s.chip, value === o.key && s.chipOn, pressed && { opacity: 0.85 }]}>
      <Text style={value === o.key ? s.chipTextOn : s.chipText}>{o.label}</Text></Pressable>))}</View>);
}
export function FilterStep({ step, label, children }: { step: number; label: string; children: React.ReactNode }) {
  return (<View style={s.stepCard}><View style={s.stepHead}>
    <View style={s.stepNum}><Text style={s.stepNumText}>{step}</Text></View>
    <Text style={s.stepLabel}>{label}</Text><Text style={s.stepArrow}>‹</Text></View>{children}</View>);
}
export function Field({ label, value, onChange, numeric, placeholder }: {
  label: string; value: string; onChange: (v: string) => void; numeric?: boolean; placeholder?: string;
}) {
  return (<View><Text style={s.fieldLabel}>{label}</Text>
    <TextInput value={value} onChangeText={onChange} placeholder={placeholder}
      keyboardType={numeric ? 'numeric' : 'default'} style={s.input} placeholderTextColor={colors.faint} /></View>);
}
export function Loading({ label = 'جارٍ الجلب…' }: { label?: string }) {
  return (<View style={s.stateBox}><ActivityIndicator color={colors.green} />
    <Text style={s.stateText}>{label}</Text></View>);
}
export function Empty({ title, body }: { title: string; body?: string }) {
  return (<View style={s.stateBox}><View style={s.emptyMark}><Text style={s.emptyMarkText}>◌</Text></View>
    <Text style={s.stateTitle}>{title}</Text>{!!body && <Text style={s.stateText}>{body}</Text>}</View>);
}
export function Stat({ value, label }: { value: string; label: string }) {
  return (<View style={s.stat}><Text style={s.statValue}>{value}</Text>
    <Text style={s.statLabel}>{label}</Text></View>);
}
export function IconBadge({ glyph, icon: Icon, bg = colors.greenSoft, fg = colors.greenDark, size = 46 }: {
  glyph?: string; icon?: any; bg?: string; fg?: string; size?: number;
}) {
  const GlyphIcon = Icon || Sprout;
  return (<View style={[s.iconBadge, { backgroundColor: bg, width: size, height: size, borderRadius: size / 3 }]}>
    <GlyphIcon color={fg} size={size * 0.52} strokeWidth={2.1} /></View>);
}
const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.beige },
  content: { paddingHorizontal: 16, paddingTop: 14, gap: 14, paddingBottom: 110, maxWidth: 760, width: '100%', alignSelf: 'center' },
  head: { gap: 3, marginTop: 2 },
  title: { fontSize: 28, fontWeight: '800', color: colors.greenDark, textAlign: 'right', fontFamily: font.semibold },
  subtitle: { fontSize: 14.5, color: colors.muted, textAlign: 'right', lineHeight: 21, fontFamily: font.semibold },
  card: { backgroundColor: colors.cream, borderColor: colors.border, borderWidth: 1,
    borderRadius: radius.lg, padding: space.lg, gap: 6, ...shadowSm },
  cardWarn: { backgroundColor: colors.warnBg, borderColor: '#ecd9ae' },
  cardDanger: { backgroundColor: colors.dangerBg, borderColor: '#efc4bd' },
  cardSoft: { backgroundColor: colors.greenSoft, borderColor: '#cfe3cb' },
  cardTitle: { fontSize: 17, fontWeight: '800', color: colors.ink, textAlign: 'right', fontFamily: font.semibold },
  cardBody: { fontSize: 15, lineHeight: 24, color: colors.muted, textAlign: 'right', fontFamily: font.semibold },
  sectionRow: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', marginTop: space.sm },
  sectionTitle: { fontSize: 19, fontWeight: '800', color: colors.greenDark, textAlign: 'right', fontFamily: font.semibold },
  sectionAction: { fontSize: 14, fontWeight: '700', color: colors.green, fontFamily: font.semibold },
  badge: { alignSelf: 'flex-end', backgroundColor: colors.greenSoft, borderRadius: radius.pill,
    paddingVertical: 3, paddingHorizontal: 10 },
  badgeWarn: { backgroundColor: colors.warnBg }, badgeDanger: { backgroundColor: colors.dangerBg },
  badgeGold: { backgroundColor: '#f7ecd2' }, badgeDark: { backgroundColor: colors.greenDark },
  badgeText: { fontSize: 12.5, fontWeight: '700', color: colors.greenDark, fontFamily: font.semibold },
  btn: { backgroundColor: colors.green, borderRadius: radius.md, paddingVertical: 14,
    paddingHorizontal: 16, alignItems: 'center', ...shadow },
  btnGhost: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: colors.green, shadowOpacity: 0, elevation: 0 },
  btnSoft: { backgroundColor: colors.greenSoft, shadowOpacity: 0, elevation: 0 },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 16, fontFamily: font.semibold },
  btnTextAlt: { color: colors.greenDark },
  chips: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.pill,
    paddingVertical: 8, paddingHorizontal: 14, backgroundColor: colors.cream },
  chipOn: { backgroundColor: colors.green, borderColor: colors.green, ...shadowSm },
  chipText: { color: colors.ink, fontSize: 14.5, fontWeight: '600', fontFamily: font.semibold },
  chipTextOn: { color: '#fff', fontWeight: '800', fontSize: 14.5, fontFamily: font.semibold },
  stepCard: { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1,
    borderRadius: radius.lg, padding: space.md, gap: space.sm, ...shadowSm },
  stepHead: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8 },
  stepNum: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.green,
    alignItems: 'center', justifyContent: 'center' },
  stepNumText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  stepLabel: { flex: 1, fontSize: 15.5, fontWeight: '800', color: colors.ink, textAlign: 'right', fontFamily: font.semibold },
  stepArrow: { fontSize: 18, color: colors.faint, fontWeight: '700' },
  fieldLabel: { textAlign: 'right', color: colors.muted, marginBottom: 5, fontSize: 14, fontWeight: '600', fontFamily: font.semibold },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, padding: 12,
    textAlign: 'right', backgroundColor: colors.cream, color: colors.ink, fontSize: 16, fontFamily: font.semibold },
  stateBox: { alignItems: 'center', gap: 8, paddingVertical: 26, paddingHorizontal: 18,
    backgroundColor: colors.cream, borderColor: colors.border, borderWidth: 1,
    borderStyle: 'dashed', borderRadius: radius.lg },
  stateTitle: { fontSize: 16, fontWeight: '800', color: colors.ink, textAlign: 'center', fontFamily: font.semibold },
  stateText: { fontSize: 14, color: colors.muted, textAlign: 'center', lineHeight: 21, fontFamily: font.semibold },
  emptyMark: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.sand,
    alignItems: 'center', justifyContent: 'center' },
  emptyMarkText: { fontSize: 26, color: colors.muted },
  stat: { flex: 1, alignItems: 'center', gap: 2, backgroundColor: colors.cream,
    borderRadius: radius.md, paddingVertical: 10, borderWidth: 1, borderColor: colors.border },
  statValue: { fontSize: 18, fontWeight: '800', color: colors.greenDark, fontFamily: font.semibold },
  statLabel: { fontSize: 12, color: colors.muted, fontWeight: '600', fontFamily: font.semibold },
  iconBadge: { alignItems: 'center', justifyContent: 'center' },
});
