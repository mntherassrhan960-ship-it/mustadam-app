import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BellRing, House, MessageCircleQuestion, Waves } from 'lucide-react-native';
import { cropImage } from '../cropImages';
import { Badge, Card, Chips, Empty, Field, IconBadge, Loading, Screen, Stat } from './common';
import { api } from '../services/api';
import CompanyScreen, { CompanyBenefits, ListingForm } from './CompanyScreen';
import { colors, font, radius, space } from '../theme/colors';

// أقسام «المزيد» — مربوطة بالخادم أو لقطة موسومة؛ ما لا يعمل يُوسم لا يُزيَّن.
export const SECTIONS = [
  ['pest', 'المكافحة'], ['directory', 'الدليل'], ['donors', 'الجهات المانحة'],
  ['market', 'السوق المركزي'], ['weather', 'الطقس'], ['orchard', 'بستاني'],
  ['irrigation', 'شبكات الري'], ['calculators', 'الحاسبات'], ['ask', 'اسأل مهندس'],
  ['community', 'المجتمع'], ['ads', 'الإعلانات'], ['library', 'المكتبة'],
  ['notifications', 'الإشعارات'],
] as const;

function Row({ title, sub, right }: { title: string; sub?: string; right?: string }) {
  return (
    <View style={s.row}>
      <View style={{ flex: 1 }}>
        <Text style={s.rowTitle}>{title}</Text>
        {!!sub && <Text style={s.rowSub}>{sub}</Text>}
      </View>
      {!!right && <Text style={s.rowRight}>{right}</Text>}
    </View>
  );
}

export default function SectionScreen({ id, back }: { id: string; back: () => void }) {
  const [data, setData] = useState<any>(null);
  const [region, setRegion] = useState('mafraq');
  const [companyId, setCompanyId] = useState<number | null>(null);
  const [showListing, setShowListing] = useState(false);
  const [nums, setNums] = useState<Record<string, string>>(
    { et0: '', kc: '0.7', area: '10', eff: '90', emitters: '270', rate: '4' });
  const title = SECTIONS.find(x => x[0] === id)?.[1] || id;
  useEffect(() => {
    setData(null);
    const load: Record<string, () => Promise<any>> = {
      pest: () => api.pestControl('olive', ''), directory: () => api.directory(),
      donors: () => api.directory('donor'), market: () => api.marketBulletin(),
      weather: () => api.weather(region), community: () => api.community(),
      ads: () => api.ads(), library: () => api.library(), notifications: () => api.notifications(),
    };
    load[id]?.().then(r => r.ok && setData(r.data));
  }, [id, region]);
  const etc = (parseFloat(nums.et0) || 0) * (parseFloat(nums.kc) || 0);
  const vol = etc * (parseFloat(nums.area) || 0) * 1000 / ((parseFloat(nums.eff) || 100) / 100);
  const q = (parseFloat(nums.emitters) || 0) * (parseFloat(nums.rate) || 0);
  const needsData = ['pest', 'directory', 'donors', 'market', 'weather', 'community', 'ads', 'library'].includes(id);
  return (
    <Screen header={
      <View style={s.topBar}>
        <Pressable onPress={back} hitSlop={10} style={s.backBtn}>
          <Text style={s.backText}>› المزيد</Text>
        </Pressable>
        <Text style={s.topTitle}>{title}</Text>
        <View style={{ width: 74 }} />
      </View>
    }>
      <View style={s.banner}>
        <Image source={cropImage(({pest:'olive',market:'tomato',orchard:'citrus',irrigation:'cucumber',library:'grapes',weather:'pepper'} as any)[id] || 'olive')} style={s.bannerImg} resizeMode="cover" />
        <LinearGradient colors={['transparent','rgba(15,51,23,0.78)']} style={s.bannerShade} />
        <Text style={s.bannerTitle}>{title}</Text>
      </View>
      {needsData && !data && <Loading />}
      {id === 'pest' && data && (
        <Card tone="danger" title="بوابة التسجيل الموثق">
          <Badge label="غير متحقق من التسجيل المحلي" tone="danger" />
          <Text style={s.body}>{data?.blocked?.join('\n') ||
            'لا مادة تُعرض كتوصية مؤكدة دون تسجيل أردني موثق وفترة أمان، حتى تصل ملصقات الشركات.'}</Text>
          <Text style={s.body}>الإدارة المتكاملة الآن: رصد، مصائد، تقليم صحي، نظافة بستان، وحفظ الأعداء الحيوية.</Text>
        </Card>
      )}
      {(id === 'directory' || id === 'donors') && companyId != null && (
        <CompanyScreen entityId={companyId} back={() => setCompanyId(null)} />)}
      {(id === 'directory' || id === 'donors') && data && companyId == null && (
        <>
        <Card>
          <View style={s.cardHead}>
            <Text style={s.cardHeadTitle}>{data.entities?.length ?? 0} جهة</Text>
            <Badge label="غير مؤكدة من المالك بعد" tone="warn" />
          </View>
          <Text style={s.muted}>اضغط أي جهة لصفحتها: بياناتها المنشورة، منتجاتها الموثقة، وطلب شراء أو عرض سعر من داخل التطبيق.</Text>
          {data.entities?.length
            ? data.entities.map((e: any, i: number) => (
                <Pressable key={e.id ?? i} onPress={() => e.id && setCompanyId(e.id)}
                  style={({ pressed }) => pressed && { opacity: 0.7 }}>
                  <Row title={e.name} sub={[e.city, e.phone].filter(Boolean).join(' • ')} right="‹" />
                </Pressable>))
            : <Empty title="لا جهات بعد" body="تُضاف من بيانات منشورة مفحوصة فقط." />}
        </Card>
        {id === 'directory' && <CompanyBenefits onList={() => setShowListing(!showListing)} />}
        {id === 'directory' && showListing && <ListingForm />}
        </>
      )}
      {id === 'market' && data && (
        <Card>
          <View style={s.cardHead}>
            <Text style={s.cardHeadTitle}>نشرة {data.bulletin?.bulletin_date ?? '…'}</Text>
            <Badge label="قرش/كغ" tone="gold" />
          </View>
          {!!data.staleWarning && <Text style={s.warnText}>{data.staleWarning}</Text>}
          {data.items?.map((i: any) => (
            <Row key={i.item} title={i.item}
              sub={`أدنى ${i.min_piasters} — أعلى ${i.max_piasters}`}
              right={`${i.common_piasters ?? '—'}`} />
          ))}
          <Text style={s.muted}>{data.bulletin?.source}</Text>
        </Card>
      )}
      {id === 'weather' && (
        <>
          <Chips value={region} onChange={setRegion} options={[
            { key: 'mafraq', label: 'المفرق' }, { key: 'amman', label: 'عمّان' },
            { key: 'irbid', label: 'إربد' }, { key: 'ghor', label: 'الأغوار الوسطى' },
            { key: 'aqaba', label: 'العقبة' }, { key: 'azraq', label: 'الأزرق' }]} />
          {data?.days?.length ? (
            <Card>
              {data.days.map((d: any) => (
                <Row key={d.date} title={d.date}
                  sub={`مطر ${d.rainMm}مم • رياح ${d.windMaxKmh}كم/س • ET0 ${d.et0Mm ?? 'غير متاح'}مم`}
                  right={`${d.tempMinC}–${d.tempMaxC}°`} />
              ))}
              <Text style={s.muted}>المصدر: {data.source}</Text>
            </Card>
          ) : data && <Empty title="الطقس الحي غير مربوط هنا" body={data.source} />}
          {data?.alerts?.map((a: any, i: number) => (
            <Card key={i} tone="warn" title={`⚠ ${a.title}`} body={a.body} />))}
        </>
      )}
      {id === 'orchard' && (
        <Card>
          <View style={s.cardHead}><IconBadge icon={House} />
            <Text style={s.cardHeadTitle}>بستانك وسجلاته</Text></View>
          <Text style={s.body}>سجّل بستانك: محصول، منطقة، مساحة بالدونم، صنف، تاريخ زراعة، تربة، نظام ري — وسجلات تقليم وتسميد ورش وحصاد لكل موسم.</Text>
          <Badge label="الحفظ على الخادم بعد تسجيل الدخول" tone="warn" />
        </Card>
      )}
      {id === 'irrigation' && (
        <Card>
          <View style={s.cardHead}><IconBadge icon={Waves} bg={colors.sky} />
            <Text style={s.cardHeadTitle}>تنقيط ورشاشات وري سطحي</Text></View>
          <Text style={s.body}>المكونات: مضخة، فلاتر، خطوط رئيسية وفرعية، نقاطات. التصميم بقطاعات متوازنة،
            وتصرف القطاع Q = عدد النقاطات × تصرف النقاطة. جرّب الحساب في الحاسبات.</Text>
        </Card>
      )}
      {id === 'calculators' && (
        <>
          <Card title="مدخلات الري">
            <Field label="ET0 (مم/يوم) من الطقس" numeric value={nums.et0}
              onChange={v => setNums({ ...nums, et0: v })} />
            <Field label="Kc معامل المحصول" numeric value={nums.kc}
              onChange={v => setNums({ ...nums, kc: v })} />
            <Field label="المساحة (دونم)" numeric value={nums.area}
              onChange={v => setNums({ ...nums, area: v })} />
            <Field label="كفاءة الري %" numeric value={nums.eff}
              onChange={v => setNums({ ...nums, eff: v })} />
            <Field label="عدد النقاطات بالقطاع" numeric value={nums.emitters}
              onChange={v => setNums({ ...nums, emitters: v })} />
            <Field label="تصرف النقاطة (لتر/ساعة)" numeric value={nums.rate}
              onChange={v => setNums({ ...nums, rate: v })} />
          </Card>
          <Card tone="soft" title="النتيجة">
            <View style={s.statsRow}>
              <Stat value={etc.toFixed(2)} label="ETc مم/يوم" />
              <Stat value={Math.round(vol).toLocaleString('ar')} label="لتر/يوم" />
              <Stat value={q.toLocaleString('ar')} label="Q لتر/ساعة" />
            </View>
            <Text style={s.muted}>ETc = ET0 × Kc. أرقام حسابية من مدخلاتك، تُضبط بالتربة والمرحلة وتحليل الماء.</Text>
          </Card>
        </>
      )}
      {id === 'ask' && (
        <Card>
          <View style={s.cardHead}><IconBadge icon={MessageCircleQuestion} bg="#f7ecd2" />
            <Text style={s.cardHeadTitle}>سؤالك للمهندس المالك</Text></View>
          <Text style={s.body}>اكتب سؤالك مع المحصول والمنطقة بعد تسجيل الدخول، ويجيب المهندس بنفسه.
            لا إجابة آلية مخترعة، ولا جرعة مبيد إلا من ملصق مسجل.</Text>
        </Card>
      )}
      {id === 'community' && data && (data.posts?.length
        ? data.posts.map((p: any, i: number) => <Card key={i} title={p.title} body={p.body} />)
        : <Empty title="المجتمع فارغ بعد" body={data.note || 'يُملأ بمحتوى حقيقي عند الإطلاق على المتاجر.'} />)}
      {id === 'ads' && data && (data.ads?.length
        ? data.ads.map((a: any, i: number) => (
            <Card key={i} title={a.title} body={`${a.price_jd ?? ''} دينار\n${a.body}`} />))
        : <Empty title="لا إعلانات بعد" body={data.note || 'إعلانات حرة للجميع؛ تُملأ عند الإطلاق.'} />)}
      {id === 'library' && data && (data.items?.length
        ? <Card>{data.items.map((i: any, k: number) => <Row key={k} title={i.title} />)}</Card>
        : <Empty title="المكتبة فارغة موسومة" body={data.note || 'حتى محتوى موثق المصدر.'} />)}
      {id === 'notifications' && (
        <Card>
          <View style={s.cardHead}><IconBadge icon={BellRing} bg={colors.warnBg} />
            <Text style={s.cardHeadTitle}>تنبيهات تهمّك</Text></View>
          <Text style={s.body}>صقيع وحر ورياح لمنطقتك، وتغيّر أسعار أصناف السوق التي تختارها،
            بتشغيل/إيقاف لكل نوع من إعدادات الخادم بعد تسجيل الدخول.</Text>
          <Badge label="داخل التطبيق فقط حتى حسابات المطور" tone="warn" />
        </Card>
      )}
    </Screen>
  );
}
const s = StyleSheet.create({
  banner: { height: 150, borderRadius: radius.lg + 4, overflow: 'hidden', backgroundColor: colors.greenDeep },
  bannerImg: { width: '100%', height: '100%' },
  bannerShade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 100 },
  bannerTitle: { position: 'absolute', right: 18, bottom: 14, fontSize: 26, color: '#fff', fontFamily: font.bold },
  topBar: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1,
    borderRadius: radius.pill, paddingVertical: 7, paddingHorizontal: 14, width: 74, alignItems: 'center' },
  backText: { color: colors.greenDark, fontWeight: '800', fontSize: 14, fontFamily: font.semibold },
  topTitle: { fontSize: 22, fontFamily: font.semibold, fontWeight: '800', color: colors.greenDark },
  cardHead: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10 },
  cardHeadTitle: { flex: 1, fontSize: 17, fontFamily: font.semibold, fontWeight: '800', color: colors.ink, textAlign: 'right' },
  body: { fontSize: 15, fontFamily: font.semibold, lineHeight: 24, color: colors.muted, textAlign: 'right' },
  muted: { fontSize: 12.5, fontFamily: font.semibold, color: colors.muted, textAlign: 'right', lineHeight: 19 },
  warnText: { fontSize: 13, fontFamily: font.semibold, color: colors.warn, textAlign: 'right', fontWeight: '700' },
  row: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10, paddingVertical: 9,
    borderBottomWidth: 1, borderBottomColor: colors.border },
  rowTitle: { fontSize: 15.5, fontFamily: font.semibold, fontWeight: '700', color: colors.ink, textAlign: 'right' },
  rowSub: { fontSize: 12.5, fontFamily: font.semibold, color: colors.muted, textAlign: 'right', marginTop: 2 },
  rowRight: { fontSize: 19, fontFamily: font.semibold, fontWeight: '800', color: colors.greenDark, minWidth: 44, textAlign: 'center' },
  statsRow: { flexDirection: 'row-reverse', gap: 8 },
});
