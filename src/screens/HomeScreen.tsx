import React, { useEffect, useRef, useState } from 'react';
import { Animated, FlatList, Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { BellRing, CloudRain, CloudSun, Droplets, House, ScanSearch, Search, ShieldCheck,
  Sprout, Store, Tractor, TriangleAlert, Wind } from 'lucide-react-native';
import { Badge, Card, IconBadge, Reveal, SectionTitle } from './common';
import { api, SNAPSHOT_NOTE } from '../services/api';
import { REGIONS17, detectLocation, regionByKey } from '../services/weather';
import { cropImage } from '../cropImages';
import { colors, font, radius, shadow, shadowLg, shadowSm, space } from '../theme/colors';

const SERVICES = [
  { icon: Sprout, title: 'البرامج', sub: 'ميزانية عناصر موثقة', route: '/programs', bg: colors.greenSoft },
  { icon: ScanSearch, title: 'التشخيص', sub: 'بالصورة وبثقة صريحة', route: '/diagnosis', bg: colors.sky },
  { icon: ShieldCheck, title: 'المكافحة', sub: 'بوابة التسجيل الموثق', route: '/more', bg: colors.warnBg },
  { icon: Store, title: 'الدليل', sub: 'شركات ومانحة وحكومية', route: '/more', bg: '#f7ecd2' },
  { icon: CloudSun, title: 'الطقس', sub: 'حي مع ET0 وتنبيهات', route: '/more', bg: colors.sky },
  { icon: Tractor, title: 'بستاني', sub: 'بساتينك وسجلاتك', route: '/more', bg: colors.greenSoft },
] as const;
const SPOT = [
  { id: 'olive', title: 'زيتون المفرق', sub: 'أول مرشح اعتماد — بانتظار توقيع المهندس', badge: 'قيد المراجعة' },
  { id: 'tomato', title: 'بندورة الأغوار', sub: 'برنامج إرشادي بنطاقات مشروطة وبيانات ناقصة معلنة', badge: 'أولوية' },
  { id: 'citrus', title: 'حمضيات الشفا', sub: 'إكثار بالتطعيم داخل برنامج المحصول', badge: 'أولوية' },
  { id: 'grapes', title: 'عنب المرتفعات', sub: 'تقليم وتربية وري بميزانية عناصر', badge: 'أولوية' },
];
const HINTS = ['ابحث عن محصول أو منطقة…', 'جرّب: زيتون المفرق', 'جرّب: بندورة بيت بلاستيكي', 'جرّب: أسعار السوق اليوم'];

export default function HomeScreen() {
  const router = useRouter(); const { width } = useWindowDimensions();
  const [market, setMarket] = useState<any>(null); const [weather, setWeather] = useState<any>(null);
  const [region, setRegion] = useState('mafraq'); const [coords, setCoords] = useState<any>(null);
  const [wErr, setWErr] = useState(''); const [wBusy, setWBusy] = useState(false);
  const loadWeather = async (r: string, c?: any) => {
    setWBusy(true); setWErr('');
    const res = await api.weather(r, c || undefined);
    if (res.ok && res.data.days?.length) setWeather(res.data);
    else { setWeather(null); setWErr(res.ok ? (res.data.error || 'تعذر جلب الطقس الحي') : res.message); }
    setWBusy(false);
  };
  const locate = async () => {
    try { const c = await detectLocation(); setCoords(c); await loadWeather(region, c); }
    catch (e: any) { setWErr(e.message); await loadWeather(region); }
  };
  const [now, setNow] = useState(new Date()); const [hint, setHint] = useState(0);
  const [spot, setSpot] = useState(0); const spotRef = useRef<FlatList>(null);
  const ken = useRef(new Animated.Value(0)).current;
  const marquee = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    api.marketBulletin().then(r => r.ok && setMarket(r.data));
    locate();
    const clock = setInterval(() => setNow(new Date()), 1000);
    const hints = setInterval(() => setHint(h => (h + 1) % HINTS.length), 3400);
    Animated.loop(Animated.sequence([
      Animated.timing(ken, { toValue: 1, duration: 13000, useNativeDriver: true }),
      Animated.timing(ken, { toValue: 0, duration: 13000, useNativeDriver: true })])).start();
    Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 900, useNativeDriver: true })])).start();
    return () => { clearInterval(clock); clearInterval(hints); };
  }, [ken, pulse]);
  useEffect(() => {
    const t = setInterval(() => {
      setSpot(s => { const n = (s + 1) % SPOT.length;
        spotRef.current?.scrollToIndex({ index: n, animated: true }); return n; });
    }, 4600);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (!market?.items?.length) return;
    marquee.setValue(0);
    const a = Animated.loop(Animated.timing(marquee,
      { toValue: 1, duration: 46000, useNativeDriver: true }));
    a.start(); return () => a.stop();
  }, [market, marquee]);
  const today = weather?.days?.[0]; const alerts = weather?.alerts || [];
  const hour = now.getHours();
  const greeting = hour < 12 ? 'صباح الخير' : hour < 18 ? 'نهارك سعيد' : 'مساء الخير';
  const clock = now.toLocaleTimeString('ar-JO', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const date = now.toLocaleDateString('ar-JO', { weekday: 'long', day: 'numeric', month: 'long' });
  const cardW = Math.min(width - 32, 728) * 0.86;
  const glass = (icon: any, value: string, label: string, tint = 'rgba(255,255,255,0.16)') => {
    const Icon = icon;
    return (<View style={[s.glass, { backgroundColor: tint }]}>
      <Icon size={20} color="#fff" strokeWidth={2.2} />
      <Text style={s.glassVal}>{value}</Text><Text style={s.glassLabel}>{label}</Text></View>);
  };
  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <View style={s.hero}>
        <Animated.Image source={require('../../assets/hero.jpg')} resizeMode="cover"
          style={[s.heroImg, { transform: [
            { scale: ken.interpolate({ inputRange: [0, 1], outputRange: [1.02, 1.14] }) },
            { translateX: ken.interpolate({ inputRange: [0, 1], outputRange: [0, -14] }) }] }]} />
        <LinearGradient colors={['rgba(15,51,23,0.18)', 'rgba(15,51,23,0.42)', 'rgba(15,51,23,0.88)']}
          style={StyleSheet.absoluteFill} />
        <View style={s.heroBody}>
          <View style={s.brandRow}>
            <Image source={require('../../assets/icon.png')} style={s.logo} />
            <View style={{ flex: 1 }}>
              <Text style={s.brand}>مستدام</Text>
              <Text style={s.brandSub}>{date} • {weather?.regionName || regionByKey(region).nameAr}، الأردن{weather?.located ? ' (موقعك)' : ''}</Text>
            </View>
            <Badge label="الأردن فقط" tone="gold" />
          </View>
          <Text style={s.greeting}>{greeting} 🌿</Text>
          <View style={s.clockRow}>
            <Animated.View style={[s.liveDot, { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }),
              transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.25] }) }] }]} />
            <Text style={s.clock}>{clock}</Text>
            <Text style={s.heroLine}>زراعة بعلم وتوقيع مهندس — بلا أرقام مخترعة</Text>
          </View>
          <Pressable onPress={() => router.push('/programs')} style={({ pressed }) => [s.search, pressed && { transform: [{ scale: 0.985 }] }]}>
            <Search size={20} color={colors.greenDark} />
            <Text style={s.searchText}>{HINTS[hint]}</Text>
          </Pressable>
          <View style={s.glassRow}>
            {glass(CloudSun, weather?.current ? `${weather.current.tempC}°` : today ? `${today.tempMinC}–${today.tempMaxC}°` : '…', 'حرارة الآن')}
            {glass(Droplets, weather?.current ? `${weather.current.humidityPct}%` : '…', 'الرطوبة')}
            {glass(CloudRain, today?.rainProb != null ? `${today.rainProb}%` : today ? `${today.rainMm}مم` : '…', 'احتمال المطر', 'rgba(125,190,220,0.34)')}
            {glass(Wind, today?.et0Mm != null ? `${today.et0Mm}` : '…', 'ET0 مم/يوم')}
          </View>
          <Text style={s.wSource}>{wBusy ? 'جارٍ جلب الطقس الحي لموقعك…'
            : weather ? `${weather.source} • حُدّث ${new Date(weather.fetchedAt).toLocaleTimeString('ar-JO', { hour: '2-digit', minute: '2-digit' })} • رياح ${weather.current?.windKmh ?? today?.windMaxKmh ?? '—'} كم/س`
            : wErr || 'الطقس الحي غير متاح الآن'}</Text>
        </View>
      </View>

      <View style={s.locBar}>
        <Pressable onPress={locate} style={s.locBtn}><Text style={s.locBtnText}>📍 موقعي</Text></Pressable>
        <Pressable onPress={() => loadWeather(region, coords)} style={s.locBtn}><Text style={s.locBtnText}>↻ تحديث الطقس</Text></Pressable>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {REGIONS17.map(r => (
            <Pressable key={r.key} onPress={() => { setRegion(r.key); setCoords(null); loadWeather(r.key); }}
              style={[s.locChip, region === r.key && !coords && s.locChipOn]}>
              <Text style={region === r.key && !coords ? s.locChipTextOn : s.locChipText}>{r.nameAr}</Text>
            </Pressable>))}
        </ScrollView>
      </View>
      {!!wErr && !weather && <Text style={[s.warnText, { marginHorizontal: 16 }]}>{wErr} — اضغط تحديث الطقس أو اختر منطقتك.</Text>}
      <View style={{gap:14}}><Reveal>
      {market?.items?.length > 0 && (
        <View style={s.marketBar}>
          <Pressable onPress={() => router.push('/more')} style={s.marketBtn}>
            <Store size={17} color="#3d2c05" />
            <Text style={s.marketBtnText}>السوق المركزي{market.bulletin?.bulletin_date ? ` · ${market.bulletin.bulletin_date}` : ''}</Text>
          </Pressable>
          <View style={s.marqueeClip}>
            <Animated.View style={[s.marquee, { transform: [{ translateX:
              marquee.interpolate({ inputRange: [0, 1], outputRange: [0, -900] }) }] }]}>
              {[...market.items, ...market.items].map((i: any, k: number) => (
                <Text key={k} style={s.marqueeItem}>{i.item} <Text style={s.marqueeVal}>{i.common_piasters ?? i.max_piasters}</Text>
                  <Text style={s.marqueeRange}> ({i.min_piasters}–{i.max_piasters} قرش/كغ)</Text>  •  </Text>
              ))}
            </Animated.View>
          </View>
        </View>
      )}
      {!!market?.staleWarning && <Text style={s.warnText}>{market.staleWarning}</Text>}

      {alerts.length > 0
        ? alerts.slice(0, 2).map((a: any, i: number) => (
            <Card key={i} tone="warn" title={`⚠ ${a.title}`} body={a.body} />))
        : <Card tone="soft" title="تنبيهات اليوم" body="لا تنبيهات صقيع أو حر أو رياح قوية في التوقع الحالي لمنطقتك." />}

      <SectionTitle title="محاصيل تحت الضوء" action="كل البرامج" onAction={() => router.push('/programs')} />
      <FlatList ref={spotRef} data={SPOT} horizontal showsHorizontalScrollIndicator={false}
        keyExtractor={x => x.id} snapToInterval={cardW + 12} decelerationRate="fast"
        contentContainerStyle={{ gap: 12, paddingHorizontal: 2 }}
        onMomentumScrollEnd={e => setSpot(Math.round(e.nativeEvent.contentOffset.x / (cardW + 12)))}
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push('/programs')} style={({ pressed }) => [s.spot, { width: cardW }, pressed && { transform: [{ scale: 0.985 }] }]}>
            <Image source={cropImage(item.id)} style={s.spotImg} resizeMode="cover" />
            <LinearGradient colors={['transparent', 'rgba(15,51,23,0.88)']} style={s.spotShade} />
            <View style={s.spotBody}>
              <Badge label={item.badge} tone="gold" />
              <Text style={s.spotTitle}>{item.title}</Text>
              <Text style={s.spotSub}>{item.sub}</Text>
            </View>
          </Pressable>
        )} />
      <View style={s.dots}>{SPOT.map((x, i) => <View key={x.id} style={[s.dot, i === spot && s.dotOn]} />)}</View>

      <SectionTitle title="خدمات القلب" />
      <View style={s.grid}>
        {SERVICES.map(v => (
          <Pressable key={v.title} onPress={() => router.push(v.route as any)}
            style={({ pressed }) => [s.tile, pressed && { transform: [{ scale: 0.972 }] }]}>
            <IconBadge icon={v.icon} bg={v.bg} />
            <Text style={s.tileTitle}>{v.title}</Text>
            <Text style={s.tileSub}>{v.sub}</Text>
          </Pressable>
        ))}
      </View>

      {weather?.days?.length > 0 && (<>
        <SectionTitle title={`طقس ${weather?.regionName || regionByKey(region).nameAr} — 7 أيام`} action="كل المناطق" onAction={() => router.push('/more')} />
        <Card>
          <View style={s.week}>
            {weather.days.map((d: any) => {
              const h = 18 + Math.max(0, Math.min(54, (d.tempMaxC - 5) * 1.7));
              return (<View key={d.date} style={s.day}>
                <Text style={s.dayTemp}>{d.tempMaxC}°</Text>
                <View style={[s.dayBar, { height: h }]} />
                <Text style={s.dayMin}>{d.tempMinC}°</Text>
                <Text style={s.dayName}>{new Date(d.date + 'T12:00:00').toLocaleDateString('ar-JO', { weekday: 'short' })}</Text>
              </View>);
            })}
          </View>
          <Text style={s.muted}>{weather.source} • ET0 اليوم {today?.et0Mm ?? '—'} مم</Text>
        </Card>
      </>)}

      <Card tone="soft" title="ابدأ من هنا"
        body="اختر محصولك ومنطقتك في البرامج، وستخرج ميزانية عناصر بنطاقات مشروطة وبيانات ناقصة معلنة — ولا يُسمّى أي برنامج معتمداً إلا بتوقيع المهندس المالك، ولا مبيد إلا بتسجيل أردني موثق وفترة أمان." />
      <Text style={s.note}>{SNAPSHOT_NOTE}</Text>
      </Reveal></View>
    </ScrollView>
  );
}
const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.beige },
  content: { paddingBottom: 118, gap: 14 },
  hero: { height: 452, overflow: 'hidden', backgroundColor: colors.greenDeep, ...shadowLg },
  heroImg: { width: '100%', height: '100%' },
  heroBody: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 18, gap: 10,
    maxWidth: 760, width: '100%', alignSelf: 'center' },
  brandRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10 },
  logo: { width: 50, height: 50, borderRadius: 15, borderWidth: 2, borderColor: 'rgba(255,255,255,0.75)' },
  brand: { fontSize: 31, color: '#fff', textAlign: 'right', fontFamily: font.bold },
  brandSub: { fontSize: 13, color: '#e8f2e2', textAlign: 'right', fontFamily: font.semibold },
  greeting: { fontSize: 27, color: '#fff', textAlign: 'right', fontFamily: font.bold, marginTop: 6 },
  clockRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8 },
  liveDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#8ee08a' },
  clock: { fontSize: 16, color: '#fff', fontFamily: font.bold },
  heroLine: { flex: 1, fontSize: 13.5, color: '#eef6e9', textAlign: 'right', fontFamily: font.semibold },
  search: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10, backgroundColor: '#fff',
    borderRadius: 999, paddingVertical: 13, paddingHorizontal: 18, ...shadow },
  searchText: { flex: 1, fontSize: 15, color: colors.muted, textAlign: 'right', fontFamily: font.medium },
  glassRow: { flexDirection: 'row-reverse', gap: 8 },
  glass: { flex: 1, alignItems: 'center', gap: 2, borderRadius: 18, paddingVertical: 10,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  glassVal: { fontSize: 17, color: '#fff', fontFamily: font.bold },
  glassLabel: { fontSize: 11.5, color: '#e8f2e2', fontFamily: font.semibold },
  marketBar: { flexDirection: 'row-reverse', alignItems: 'center', gap: 0, marginHorizontal: 16,
    backgroundColor: colors.greenDark, borderRadius: 999, overflow: 'hidden', ...shadow },
  marketBtn: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, backgroundColor: '#e9c46a',
    paddingVertical: 11, paddingHorizontal: 14 },
  marketBtnText: { fontSize: 13.5, color: '#3d2c05', fontFamily: font.bold },
  marqueeClip: { flex: 1, overflow: 'hidden' },
  marquee: { flexDirection: 'row', width: 2400, paddingHorizontal: 10 },
  marqueeItem: { fontSize: 14, color: '#fff', fontFamily: font.semibold },
  marqueeVal: { fontSize: 16, color: '#ffe9a8', fontFamily: font.bold },
  marqueeRange: { fontSize: 12, color: '#cfe3cb' },
  warnText: { fontSize: 13, color: colors.warn, textAlign: 'right', fontFamily: font.bold },
  spot: { height: 218, borderRadius: 24, overflow: 'hidden', backgroundColor: colors.greenDeep, ...shadowLg },
  spotImg: { width: '100%', height: '100%' },
  spotShade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 150 },
  spotBody: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 18, gap: 5, alignItems: 'flex-end' },
  spotTitle: { fontSize: 25, color: '#fff', textAlign: 'right', fontFamily: font.bold },
  spotSub: { fontSize: 14, color: '#eef6e9', textAlign: 'right', fontFamily: font.semibold },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: -4 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.sand },
  dotOn: { width: 22, backgroundColor: colors.green },
  grid: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 10, marginHorizontal: 16 },
  tile: { width: '48.6%', backgroundColor: colors.cream, borderColor: colors.border, borderWidth: 1,
    borderRadius: radius.lg, padding: space.md, gap: 5, alignItems: 'flex-end', ...shadowSm },
  tileTitle: { fontSize: 17, color: colors.ink, fontFamily: font.bold },
  tileSub: { fontSize: 12.5, color: colors.muted, textAlign: 'right', lineHeight: 18, fontFamily: font.medium },
  week: { flexDirection: 'row-reverse', alignItems: 'flex-end', gap: 6 },
  day: { flex: 1, alignItems: 'center', gap: 4 },
  dayBar: { width: 18, borderRadius: 9, backgroundColor: colors.leaf },
  dayTemp: { fontSize: 14, color: colors.greenDark, fontFamily: font.bold },
  dayMin: { fontSize: 12, color: colors.muted, fontFamily: font.semibold },
  dayName: { fontSize: 12, color: colors.ink, fontFamily: font.semibold },
  muted: { fontSize: 12.5, color: colors.muted, textAlign: 'right', lineHeight: 19, fontFamily: font.medium },
  wSource: { fontSize: 11.5, color: '#e8f2e2', textAlign: 'right', fontFamily: font.semibold },
  locBar: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, marginHorizontal: 16 },
  locBtn: { backgroundColor: colors.green, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 12 },
  locBtnText: { color: '#fff', fontSize: 13, fontFamily: font.bold },
  locChip: { borderWidth: 1, borderColor: colors.border, borderRadius: 999, paddingVertical: 7,
    paddingHorizontal: 11, backgroundColor: colors.cream },
  locChipOn: { backgroundColor: colors.greenDark, borderColor: colors.greenDark },
  locChipText: { fontSize: 13, color: colors.ink, fontFamily: font.semibold },
  locChipTextOn: { fontSize: 13, color: '#fff', fontFamily: font.bold },
  note: { fontSize: 12, color: colors.faint, textAlign: 'center', lineHeight: 18, fontFamily: font.medium },
});
