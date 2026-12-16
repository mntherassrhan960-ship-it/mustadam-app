import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { BellRing, BookOpen, Calculator, ChevronLeft, CloudSun, HeartHandshake, House,
  Megaphone, MessageCircleQuestion, ShieldCheck, Store, Tractor, Users, Waves } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { IconBadge, Screen, SectionTitle } from './common';
import SectionScreen, { SECTIONS } from './SectionsScreen';
import { cropImage } from '../cropImages';
import { colors, font, radius, shadowSm, space } from '../theme/colors';

const META: Record<string, [any, string, string, string?]> = {
  pest: [ShieldCheck, 'بوابة التسجيل الموثق', colors.warnBg, 'olive'],
  directory: [Store, 'شركات وجهات أردنية', '#f7ecd2'],
  donors: [HeartHandshake, 'جهات مانحة وداعمة', colors.sky],
  market: [Store, 'أسعار الجملة اليومية', '#f7ecd2', 'tomato'],
  weather: [CloudSun, 'طقس حي وتنبيهات', colors.sky],
  orchard: [Tractor, 'بساتينك وسجلاتك', colors.greenSoft, 'citrus'],
  irrigation: [Waves, 'شبكات وتصميم وحساب', colors.sky, 'cucumber'],
  calculators: [Calculator, 'ETc وتصرف القطاعات', colors.greenSoft],
  ask: [MessageCircleQuestion, 'سؤال للمهندس المالك', '#f7ecd2'],
  community: [Users, 'تجارب ووظائف وخبرات', colors.greenSoft],
  ads: [Megaphone, 'إعلانات حرة للجميع', colors.warnBg],
  library: [BookOpen, 'محتوى موثق المصدر', colors.sky, 'grapes'],
  notifications: [BellRing, 'صقيع وحر وسوق', colors.warnBg],
};
const GROUPS: [string, string[]][] = [
  ['مزرعتي', ['orchard', 'irrigation', 'calculators', 'pest']],
  ['السوق والطقس', ['market', 'weather', 'directory', 'donors']],
  ['المعرفة والمجتمع', ['library', 'ask', 'community', 'ads', 'notifications']],
];
export default function MoreScreen() {
  const [section, setSection] = useState<string | null>(null);
  if (section) return <SectionScreen id={section} back={() => setSection(null)} />;
  const label = (id: string) => SECTIONS.find(x => x[0] === id)?.[1] || id;
  return (
    <Screen title="المزيد" subtitle="كل أقسام مستدام في مكان واحد">
      {GROUPS.map(([group, ids]) => (
        <View key={group} style={{ gap: 10 }}>
          <SectionTitle title={group} />
          <View style={s.grid}>
            {ids.map(id => {
              const [Icon, sub, bg, img] = META[id];
              return (
                <Pressable key={id} onPress={() => setSection(id)}
                  style={({ pressed }) => [s.tile, pressed && { transform: [{ scale: 0.972 }] }]}>
                  {img ? (
                    <View style={s.tileImgWrap}>
                      <Image source={cropImage(img)} style={s.tileImg} resizeMode="cover" />
                      <LinearGradient colors={['transparent', 'rgba(15,51,23,0.45)']} style={s.tileShade} />
                    </View>
                  ) : <IconBadge icon={Icon} bg={bg} />}
                  <View style={s.tileText}>
                    <Text style={s.tileTitle}>{label(id)}</Text>
                    <Text style={s.tileSub}>{sub}</Text>
                  </View>
                  <ChevronLeft size={18} color={colors.faint} />
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
      <Text style={s.note}>المجتمع والإعلانات يُملآن بمحتوى حقيقي عند الإطلاق على المتاجر.</Text>
    </Screen>
  );
}
const s = StyleSheet.create({
  grid: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 10 },
  tile: { width: '48.6%', backgroundColor: colors.cream, borderColor: colors.border, borderWidth: 1,
    borderRadius: radius.lg, padding: 10, gap: 8, alignItems: 'flex-end', ...shadowSm },
  tileImgWrap: { width: '100%', height: 74, borderRadius: radius.md, overflow: 'hidden' },
  tileImg: { width: '100%', height: '100%' },
  tileShade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 44 },
  tileText: { width: '100%', gap: 2 },
  tileTitle: { fontSize: 16.5, color: colors.ink, textAlign: 'right', fontFamily: font.bold },
  tileSub: { fontSize: 12.5, color: colors.muted, textAlign: 'right', lineHeight: 18, fontFamily: font.medium },
  note: { fontSize: 12.5, color: colors.faint, textAlign: 'center', lineHeight: 19, fontFamily: font.medium },
});
