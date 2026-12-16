import React, { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Badge, Card, IconBadge, Loading, Screen, SectionTitle, Stat } from './common';
import { api, SNAPSHOT_NOTE } from '../services/api';
import { colors, radius, shadow, shadowSm, space } from '../theme/colors';

const SERVICES = [
  { glyph: '✿', title: 'البرامج', sub: 'ميزانية عناصر موثقة', route: '/programs', bg: colors.greenSoft },
  { glyph: '◎', title: 'التشخيص', sub: 'بالصورة وبثقة صريحة', route: '/diagnosis', bg: colors.sky },
  { glyph: '⛨', title: 'المكافحة', sub: 'بوابة التسجيل الموثق', route: '/more', bg: colors.warnBg },
  { glyph: '☰', title: 'الدليل', sub: 'شركات ومانحة وحكومية', route: '/more', bg: '#f7ecd2' },
  { glyph: '☀', title: 'الطقس', sub: 'حي مع ET0 وتنبيهات', route: '/more', bg: colors.sky },
  { glyph: '⌂', title: 'بستاني', sub: 'بساتينك وسجلاتك', route: '/more', bg: colors.greenSoft },
] as const;

export default function HomeScreen() {
  const router = useRouter();
  const [market, setMarket] = useState<any>(null);
  const [weather, setWeather] = useState<any>(null);
  useEffect(() => {
    api.marketBulletin().then(r => r.ok && setMarket(r.data));
    api.weather('mafraq').then(r => r.ok && setWeather(r.data));
  }, []);
  const today = weather?.days?.[0];
  const alerts = weather?.alerts || [];
  return (
    <Screen header={
      <View style={s.hero}>
        <Image source={require('../../assets/hero.jpg')} style={s.heroImg} resizeMode="cover" />
        <View style={s.heroShade} />
        <View style={s.heroBody}>
          <View style={s.brandRow}>
            <Image source={require('../../assets/icon.png')} style={s.logo} />
            <View style={{ flex: 1 }}>
              <Text style={s.brand}>مستدام</Text>
              <Text style={s.brandSub}>زراعة أردنية بعلم وتوقيع مهندس</Text>
            </View>
            <Badge label="الأردن فقط" tone="gold" />
          </View>
          <Text style={s.heroLine}>برامج وتشخيص ومكافحة ودليل وطقس وسوق — في مكان واحد، بلا أرقام مخترعة.</Text>
          <View style={s.heroBadges}>
            <Badge label="الاعتماد بتوقيع المهندس" tone="dark" />
            <Badge label="لا مبيد بلا تسجيل موثق" tone="dark" />
          </View>
        </View>
      </View>
    }>
      <SectionTitle title="طقس المفرق اليوم" action="كل المناطق" onAction={() => router.push('/more')} />
      {today ? (
        <Card>
          <View style={s.statsRow}>
            <Stat value={`${today.tempMinC}–${today.tempMaxC}°`} label="الحرارة °م" />
            <Stat value={today.et0Mm != null ? `${today.et0Mm}` : '—'} label="ET0 مم" />
            <Stat value={`${today.rainMm ?? 0}`} label="مطر مم" />
            <Stat value={`${today.windMaxKmh ?? '—'}`} label="رياح كم/س" />
          </View>
          <Text style={s.muted}>{weather.source}</Text>
        </Card>
      ) : <Card body={weather?.source || 'جارٍ جلب الطقس الحي…'} />}
      {alerts.length > 0
        ? alerts.map((a: any, i: number) => (
            <Card key={i} tone="warn" title={`⚠ ${a.title}`} body={a.body} />))
        : <Card tone="soft" title="تنبيهات اليوم" body="لا تنبيهات صقيع أو حر أو رياح قوية في التوقع الحالي لمنطقتك." />}

      <SectionTitle title="خدمات القلب" />
      <View style={s.grid}>
        {SERVICES.map(v => (
          <Pressable key={v.title} onPress={() => router.push(v.route as any)}
            style={({ pressed }) => [s.tile, pressed && { opacity: 0.88 }]}>
            <IconBadge glyph={v.glyph} bg={v.bg} />
            <Text style={s.tileTitle}>{v.title}</Text>
            <Text style={s.tileSub}>{v.sub}</Text>
          </Pressable>
        ))}
      </View>

      <SectionTitle title="السوق المركزي — عمّان" action="النشرة كاملة" onAction={() => router.push('/more')} />
      {market?.items ? (
        <Card>
          <View style={s.marketHead}>
            <Badge label={`نشرة ${market.bulletin?.bulletin_date ?? ''}`} tone="gold" />
            <Text style={s.muted}>قرش/كغ: أدنى – أكثر شيوعاً – أعلى</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.ticker}>
            {market.items.map((i: any) => (
              <View key={i.item} style={s.priceChip}>
                <Text style={s.priceItem}>{i.item}</Text>
                <Text style={s.priceVal}>{i.common_piasters ?? i.max_piasters}</Text>
                <Text style={s.priceRange}>{i.min_piasters}–{i.max_piasters} قرش/كغ</Text>
              </View>
            ))}
          </ScrollView>
          {!!market.staleWarning && <Text style={s.warnText}>{market.staleWarning}</Text>}
          <Text style={s.muted}>{market.bulletin?.source}</Text>
        </Card>
      ) : <Loading label="جارٍ جلب نشرة السوق…" />}

      <Card tone="soft" title="ابدأ من هنا"
        body="اختر محصولك ومنطقتك في البرامج، وستخرج ميزانية عناصر بنطاقات مشروطة وبيانات ناقصة معلنة — ولا يُسمّى أي برنامج معتمداً إلا بتوقيع المهندس المالك." />
      <Text style={s.note}>{SNAPSHOT_NOTE}</Text>
    </Screen>
  );
}
const s = StyleSheet.create({
  hero: { borderRadius: radius.lg + 6, overflow: 'hidden', ...shadow, backgroundColor: colors.greenDeep },
  heroImg: { width: '100%', height: 218 },
  heroShade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 150,
    backgroundColor: 'rgba(15,51,23,0.55)' },
  heroBody: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: space.lg, gap: 8 },
  brandRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10 },
  logo: { width: 48, height: 48, borderRadius: 14, borderWidth: 2, borderColor: 'rgba(255,255,255,0.7)' },
  brand: { fontSize: 30, fontWeight: '800', color: '#fff', textAlign: 'right' },
  brandSub: { fontSize: 13.5, color: '#e8f2e2', textAlign: 'right', fontWeight: '600' },
  heroLine: { fontSize: 15, lineHeight: 23, color: '#fff', textAlign: 'right', fontWeight: '600' },
  heroBadges: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 },
  statsRow: { flexDirection: 'row-reverse', gap: 8 },
  muted: { fontSize: 12.5, color: colors.muted, textAlign: 'right', lineHeight: 19 },
  warnText: { fontSize: 13, color: colors.warn, textAlign: 'right', fontWeight: '700' },
  grid: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 10 },
  tile: { width: '48.4%', backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1,
    borderRadius: radius.lg, padding: space.md, gap: 5, alignItems: 'flex-end', ...shadowSm },
  tileTitle: { fontSize: 17, fontWeight: '800', color: colors.ink },
  tileSub: { fontSize: 12.5, color: colors.muted, textAlign: 'right', lineHeight: 18 },
  marketHead: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  ticker: { flexDirection: 'row-reverse', gap: 10, paddingVertical: 4 },
  priceChip: { backgroundColor: colors.cream, borderColor: colors.border, borderWidth: 1,
    borderRadius: radius.md, paddingVertical: 10, paddingHorizontal: 14, alignItems: 'center', minWidth: 96 },
  priceItem: { fontSize: 14, fontWeight: '700', color: colors.ink },
  priceVal: { fontSize: 24, fontWeight: '800', color: colors.greenDark },
  priceRange: { fontSize: 11.5, color: colors.muted },
  note: { fontSize: 12, color: colors.faint, textAlign: 'center', lineHeight: 18 },
});
