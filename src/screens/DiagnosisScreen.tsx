import React, { useEffect, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { Camera, ScanSearch } from 'lucide-react-native';
import { cropImage } from '../cropImages';
import { Badge, Btn, Card, Chips, Field, FilterStep, IconBadge, Screen, SectionTitle } from './common';
import { api } from '../services/api';
import { REGIONS17 } from '../services/weather';
import { UNKNOWN_VARIETY, VARIETIES, VARIETIES_NOTE } from '../data/varieties';
import { colors, font, radius, shadowSm, space } from '../theme/colors';

// بروتوكول ثقة عالية: حتى 3 صور بأدوار محددة + صنف وسياق كامل، وثقة لا تُعرض
// «عالية» إلا بعلامات واضحة واتساق — عند الغموض يُطلب المزيد بدل جزم مضلّل.
const SLOTS = [
  { role: 'leaf_close', title: '١) ورقة قريبة', sub: 'العرض يملأ الإطار، إضاءة نهار، بلا ظل ولا اهتزاز' },
  { role: 'whole_plant', title: '٢) النبات كاملاً', sub: 'يظهر توزيع الأعراض: أوراق قديمة أم جديدة، جهة واحدة أم الكل' },
  { role: 'fruit_root', title: '٣) ثمرة/جذر (عند الحاجة)', sub: 'إذا كان العرض على الثمرة أو تشك بالجذر/الساق' },
] as const;
const STATUS_AR: Record<string, string> = {
  analyzed: 'تم التحليل البصري', needs_more_info: 'يحتاج صورة/معلومة إضافية قبل الجزم',
  vision_not_connected: 'التحليل البصري غير مربوط بعد — لا مفتاح خدمة عند الاستضافة',
  vision_unclear: 'الصورة/الرد غير واضح — لا جزم',
  image_too_small_or_unclear: 'الصورة صغيرة أو غير واضحة — أعد التصوير',
  vision_error: 'تعذر التحليل البصري', no_image: 'لا صورة',
};

type Picked = { role: string; uri: string; imageBase64: string; width?: number; height?: number };

export default function DiagnosisScreen() {
  const [crops, setCrops] = useState<any[]>([]);
  const [crop, setCrop] = useState('olive');
  const [variety, setVariety] = useState(UNKNOWN_VARIETY);
  const [varietyFree, setVarietyFree] = useState('');
  const [region, setRegion] = useState('mafraq');
  const [track, setTrack] = useState('traditional');
  const [age, setAge] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [images, setImages] = useState<Record<string, Picked>>({});
  const [result, setResult] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.crops().then(r => r.ok && setCrops(r.data.crops)); }, []);
  const varieties = VARIETIES[crop] || [];
  const picked = Object.values(images);

  const pick = async (role: string) => {
    if (Platform.OS === 'web') {
      const input = document.createElement('input');
      input.type = 'file'; input.accept = 'image/*';
      input.onchange = () => {
        const f = input.files?.[0]; if (!f) return;
        const reader = new FileReader();
        reader.onload = () => {
          const uri = String(reader.result);
          const img = new window.Image();
          img.onload = () => setImages(p => ({ ...p, [role]:
            { role, uri, imageBase64: uri, width: img.naturalWidth, height: img.naturalHeight } }));
          img.onerror = () => setImages(p => ({ ...p, [role]: { role, uri, imageBase64: uri } }));
          img.src = uri;
        };
        reader.readAsDataURL(f);
      };
      input.click(); return;
    }
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setResult({ status: 'vision_unclear', nextSteps: 'لم يُمنح إذن الصور — فعّله من إعدادات الهاتف ثم أعد المحاولة.' });
      return;
    }
    const r = await ImagePicker.launchImageLibraryAsync(
      { mediaTypes: ['images'], base64: true, quality: 0.85 });
    const a = r.assets?.[0];
    if (a?.base64) setImages(p => ({ ...p, [role]: { role, uri: a.uri,
      imageBase64: a.base64!, width: a.width, height: a.height } }));
  };

  const submit = async () => {
    if (!picked.length) {
      setResult({ status: 'no_image', needsMoreInfo: true,
        requestedInfo: ['صورة ورقة قريبة على الأقل تملأ الإطار'],
        nextSteps: 'ارفع صورة واحدة على الأقل؛ ثلاث صور (ورقة، نبات كامل، ثمرة/جذر) تعطي أعلى ثقة.' });
      return;
    }
    setBusy(true);
    const finalVariety = variety === UNKNOWN_VARIETY && varietyFree.trim()
      ? varietyFree.trim() : variety;
    const r = await api.diagnose({ crop, variety: finalVariety, region, track,
      plantAge: age.trim() || null, symptoms: symptoms.trim() || null,
      images: picked.map(({ role, imageBase64, width, height }) =>
        ({ role, imageBase64, width, height })) });
    if (r.ok) setResult(r.data);
    setBusy(false);
  };

  const signs: string[] = Array.isArray(result?.visibleSigns) ? result.visibleSigns
    : result?.visibleSigns ? [result.visibleSigns] : [];
  return (
    <Screen title="التشخيص بالصورة" subtitle="تحليل بصري بثقة محسوبة من الأدلة، ولا مادة مكافحة دون تسجيل أردني موثق وفترة أمان">
      <View style={s.banner}>
        <Image source={cropImage(crop)} style={s.bannerImg} resizeMode="cover" />
        <LinearGradient colors={['transparent', 'rgba(15,51,23,0.82)']} style={s.bannerShade} />
        <View style={s.bannerBody}><ScanSearch size={26} color="#fff" />
          <Text style={s.bannerTitle}>ثلاث صور = ثقة أعلى</Text>
          <Text style={s.bannerSub}>ورقة قريبة + النبات كاملاً + ثمرة/جذر، مع الصنف والأعراض</Text></View>
      </View>
      <FilterStep step={1} label={`المحصول — كل المحاصيل (${crops.length || 51})`}>
        <Chips value={crop} onChange={(k) => { setCrop(k); setVariety(UNKNOWN_VARIETY); setVarietyFree(''); }}
          options={crops.map(c => ({ key: c.id || c.nameAr, label: c.nameAr || c.name_ar }))} />
      </FilterStep>
      <FilterStep step={2} label="الصنف">
        <Chips value={variety} onChange={setVariety}
          options={[...varieties.map(v => ({ key: v, label: v })),
            { key: UNKNOWN_VARIETY, label: UNKNOWN_VARIETY }]} />
        {variety === UNKNOWN_VARIETY &&
          <Field label="اكتب الصنف كما تعرفه (اختياري)" value={varietyFree}
            onChange={setVarietyFree} placeholder="مثال: نبالي محسن" />}
        <Text style={s.hint}>{varieties.length
          ? VARIETIES_NOTE
          : 'أصناف هذا المحصول غير موثقة بعد في «مستدام» — اختر «غير معروف/أخرى» واكتب الاسم إن عرفته.'}</Text>
      </FilterStep>
      <FilterStep step={3} label="المنطقة والمسار والعمر">
        <Chips value={region} onChange={setRegion}
          options={REGIONS17.map(r => ({ key: r.key, label: r.nameAr }))} />
        <Chips value={track} onChange={setTrack} options={[
          { key: 'traditional', label: 'تقليدي' }, { key: 'organic', label: 'عضوي' }]} />
        <Field label="عمر النبات/الشجرة (اختياري)" value={age} onChange={setAge}
          placeholder="مثال: ٥ سنوات، أو شتلة شهرين" />
        <Field label="الأعراض بكتابتك (ترفع الثقة)" value={symptoms} onChange={setSymptoms}
          placeholder="متى بدأت؟ تنتشر؟ على أوراق قديمة أم جديدة؟ ري وتسميد أخير؟" />
      </FilterStep>
      <FilterStep step={4} label={`الصور (${picked.length} من 3)`}>
        {SLOTS.map(slot => {
          const im = images[slot.role];
          return (
            <Pressable key={slot.role} onPress={() => pick(slot.role)}
              style={({ pressed }) => [s.drop, im && s.dropOn, pressed && { opacity: 0.9 }]}>
              {im ? <Image source={{ uri: im.uri }} style={s.thumb} resizeMode="cover" />
                : <IconBadge icon={Camera} size={46} bg={colors.sky} />}
              <View style={s.dropText}>
                <Text style={s.dropTitle}>{slot.title}{im ? ' ✓' : ''}</Text>
                <Text style={s.dropSub}>{im
                  ? `${im.width && im.height ? `${im.width}×${im.height} — ` : ''}اضغط للاستبدال`
                  : slot.sub}</Text>
              </View>
            </Pressable>);
        })}
        <Text style={s.hint}>فحص الجودة تلقائي: صورة صغيرة أو دقة منخفضة تُرفض صراحة بدل تخمين. «عالية» لا تظهر إلا بعلامات واضحة واتساق مع الصنف والسياق.</Text>
      </FilterStep>
      <Btn label={busy ? 'جارٍ التحليل…' : 'حلّل الصور'} onPress={submit} />
      {result && (
        <Card title="نتيجة التشخيص">
          <View style={s.badges}>
            <Badge label={STATUS_AR[result.status] || result.status} tone="gold" />
            {!!result.categoryAr && result.category !== 'unknown' &&
              <Badge label={`التصنيف: ${result.categoryAr}`} />}
            <Badge tone={result.confidenceLabel === 'عالية' ? 'dark' : 'warn'}
              label={result.confidence != null
                ? `الثقة: ${Math.round(result.confidence * 100)}% (${result.confidenceLabel || ''})`
                : 'الثقة: لا رقم مخترع'} />
          </View>
          {!!result.confidenceCapped && <Text style={s.body}>{result.confidenceCapped}</Text>}
          {signs.length > 0 && <>
            <Text style={s.subTitle}>العلامات البصرية</Text>
            {signs.map((x, i) => <Text key={i} style={s.body}>• {x}</Text>)}</>}
          {Array.isArray(result.differential) && result.differential.length > 0 && <>
            <Text style={s.subTitle}>تشخيص تفريقي</Text>
            {result.differential.map((d: any, i: number) =>
              <Text key={i} style={s.body}>• {d.categoryAr}: {d.reason}</Text>)}</>}
          {Array.isArray(result.imageQuality?.issues) && result.imageQuality.issues.length > 0 &&
            <Text style={s.body}>جودة الصور: {result.imageQuality.issues.join('؛ ')}</Text>}
          {result.needsMoreInfo && Array.isArray(result.requestedInfo) && result.requestedInfo.length > 0 && <>
            <Text style={s.subTitle}>حتى نجزم نحتاج</Text>
            {result.requestedInfo.map((x: string, i: number) =>
              <Text key={i} style={s.body}>• {x}</Text>)}</>}
          {!!result.nextSteps && <Text style={s.body}>{result.nextSteps}</Text>}
          <Text style={s.warnText}>{result.pesticide ||
            'لا مادة مسماة — بوابة التسجيل الموثق، وملصق المنتج الأردني هو الحاكم'}</Text>
        </Card>
      )}
      <SectionTitle title="قبل ما تصوّر" />
      <Card tone="soft" body="نبات واحد يملأ الإطار، إضاءة نهار، ورقة جافة، ويد ثابتة. صورة بعيدة أو مهتزة تُرفض صراحة بدل تخمين يضلّلك. المادة الفعالة المرجعية وفترة أمانها الموثقة فقط عند الحاجة، واختيار منتج مسجل أردنياً وجرعته وفترة أمانه من ملصقه فقط." />
    </Screen>
  );
}
const s = StyleSheet.create({
  banner: { height: 190, borderRadius: radius.lg + 4, overflow: 'hidden', backgroundColor: colors.greenDeep },
  bannerImg: { width: '100%', height: '100%' },
  bannerShade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 130 },
  bannerBody: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 18, gap: 4, alignItems: 'flex-end' },
  bannerTitle: { fontSize: 23, color: '#fff', fontFamily: font.bold },
  bannerSub: { fontSize: 13.5, color: '#eef6e9', fontFamily: font.semibold },
  hint: { fontSize: 12.5, fontFamily: font.semibold, lineHeight: 19, color: colors.muted, textAlign: 'right' },
  drop: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12, padding: 14,
    backgroundColor: colors.cream, borderColor: colors.green, borderWidth: 1.5,
    borderStyle: 'dashed', borderRadius: radius.lg },
  dropOn: { borderStyle: 'solid', backgroundColor: colors.greenSoft },
  dropText: { flex: 1, gap: 2, alignItems: 'flex-end' },
  dropTitle: { fontSize: 16, fontFamily: font.semibold, fontWeight: '800', color: colors.greenDark },
  dropSub: { fontSize: 12.5, fontFamily: font.semibold, color: colors.muted, textAlign: 'right', lineHeight: 18 },
  thumb: { width: 56, height: 56, borderRadius: radius.md },
  badges: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 },
  subTitle: { fontSize: 15.5, fontFamily: font.semibold, fontWeight: '800', color: colors.greenDark, textAlign: 'right' },
  body: { fontSize: 15, fontFamily: font.semibold, lineHeight: 24, color: colors.muted, textAlign: 'right' },
  warnText: { fontSize: 14, fontFamily: font.semibold, color: colors.warn, textAlign: 'right', fontWeight: '700', lineHeight: 22 },
});
