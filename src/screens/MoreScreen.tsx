import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { IconBadge, Screen } from './common';
import SectionScreen, { SECTIONS } from './SectionsScreen';
import { colors, radius, shadowSm, space } from '../theme/colors';

const META: Record<string, [string, string, string]> = {
  pest: ['⛨', 'بوابة التسجيل الموثق', colors.warnBg],
  directory: ['☰', 'شركات وجهات أردنية', '#f7ecd2'],
  donors: ['♡', 'جهات مانحة وداعمة', colors.sky],
  market: ['◈', 'أسعار الجملة اليومية', '#f7ecd2'],
  weather: ['☀', 'طقس حي وتنبيهات', colors.sky],
  orchard: ['⌂', 'بساتينك وسجلاتك', colors.greenSoft],
  irrigation: ['≋', 'شبكات وتصميم وحساب', colors.sky],
  calculators: ['∑', 'ETc وتصرف القطاعات', colors.greenSoft],
  ask: ['؟', 'سؤال للمهندس المالك', '#f7ecd2'],
  community: ['☺', 'تجارب ووظائف وخبرات', colors.greenSoft],
  ads: ['▣', 'إعلانات حرة للجميع', colors.warnBg],
  library: ['▤', 'محتوى موثق المصدر', colors.sky],
  notifications: ['◔', 'صقيع وحر وسوق', colors.warnBg],
};

export default function MoreScreen() {
  const [section, setSection] = useState<string | null>(null);
  if (section) return <SectionScreen id={section} back={() => setSection(null)} />;
  return (
    <Screen title="المزيد ⋯" subtitle="كل أقسام مستدام في مكان واحد">
      <View style={s.grid}>
        {SECTIONS.map(([id, label]) => {
          const [glyph, sub, bg] = META[id] || ['•', '', colors.greenSoft];
          return (
            <Pressable key={id} onPress={() => setSection(id)}
              style={({ pressed }) => [s.tile, pressed && { opacity: 0.88 }]}>
              <IconBadge glyph={glyph} bg={bg} />
              <Text style={s.tileTitle}>{label}</Text>
              <Text style={s.tileSub}>{sub}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={s.note}>المجتمع والإعلانات يُملآن بمحتوى حقيقي عند الإطلاق على المتاجر.</Text>
    </Screen>
  );
}
const s = StyleSheet.create({
  grid: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 10 },
  tile: { width: '48.4%', backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1,
    borderRadius: radius.lg, padding: space.md, gap: 5, alignItems: 'flex-end', ...shadowSm },
  tileTitle: { fontSize: 16.5, fontWeight: '800', color: colors.ink },
  tileSub: { fontSize: 12.5, color: colors.muted, textAlign: 'right', lineHeight: 18 },
  note: { fontSize: 12.5, color: colors.faint, textAlign: 'center', lineHeight: 19 },
});
