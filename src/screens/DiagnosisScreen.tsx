import React, { useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Camera, ScanSearch } from 'lucide-react-native';
import { cropImage } from '../cropImages';
import { Badge, Btn, Card, Chips, FilterStep, IconBadge, Screen, SectionTitle } from './common';
import { api } from '../services/api';
import { colors, font, radius, shadowSm, space } from '../theme/colors';

const STEPS = [
  ['١', 'صوّر', 'ورقة أو ثمرة أو جذراً يملأ الإطار بإضاءة نهارية'],
  ['٢', 'حدّد', 'المحصول والمسار عضوي أو تقليدي'],
  ['٣', 'النتيجة', 'تصنيف وثقة وعلامات ظاهرة، ورفض جزم من صورة غير واضحة'],
] as const;

export default function DiagnosisScreen() {
  const [crop, setCrop] = useState('olive'); const [track, setTrack] = useState('traditional');
  const [result, setResult] = useState<any>(null); const [busy, setBusy] = useState(false);
  const pick = () => {
    if (Platform.OS !== 'web') {
      setResult({ status: 'camera_in_native_build', category: 'unknown', confidence: null,
        nextSteps: 'الكاميرا والمعرض يعملان في نسخة المتجر؛ في المعاينة اختر صورة من المتصفح.',
        pesticide: 'لا مادة مسماة — بوابة التسجيل الموثق' });
      return;
    }
    const input = document.createElement('input');
    input.type = 'file'; input.accept = 'image/*';
    input.onchange = () => {
      const f = input.files?.[0]; if (!f) return;
      const reader = new FileReader();
      reader.onload = async () => {
        setBusy(true);
        const r = await api.diagnose({ crop, region: 'mafraq', track, imageBase64: reader.result });
        if (r.ok) setResult(r.data);
        setBusy(false);
      };
      reader.readAsDataURL(f);
    };
    input.click();
  };
  return (
    <Screen title="التشخيص بالصورة" subtitle="تصنيف صريح بالثقة، ولا مادة مكافحة دون تسجيل أردني موثق وفترة أمان">
      <View style={s.banner}>
        <Image source={cropImage(crop)} style={s.bannerImg} resizeMode="cover" />
        <LinearGradient colors={['transparent','rgba(15,51,23,0.82)']} style={s.bannerShade} />
        <View style={s.bannerBody}><ScanSearch size={26} color="#fff" />
          <Text style={s.bannerTitle}>صوّر العرض عن قرب</Text>
          <Text style={s.bannerSub}>تصنيف صريح بالثقة — ولا مادة مكافحة دون تسجيل موثق</Text></View>
      </View>
      <View style={s.steps}>
        {STEPS.map(([n, t, b]) => (
          <View key={n} style={s.step}>
            <View style={s.stepNum}><Text style={s.stepNumText}>{n}</Text></View>
            <Text style={s.stepTitle}>{t}</Text>
            <Text style={s.stepBody}>{b}</Text>
          </View>
        ))}
      </View>
      <FilterStep step={1} label="المحصول">
        <Chips value={crop} onChange={setCrop} options={[
          { key: 'olive', label: 'زيتون' }, { key: 'tomato', label: 'بندورة' },
          { key: 'cucumber', label: 'خيار' }, { key: 'citrus', label: 'حمضيات' }]} />
      </FilterStep>
      <FilterStep step={2} label="المسار">
        <Chips value={track} onChange={setTrack} options={[
          { key: 'traditional', label: 'تقليدي' }, { key: 'organic', label: 'عضوي' }]} />
      </FilterStep>
      <Pressable onPress={pick} style={({ pressed }) => [s.drop, pressed && { opacity: 0.9 }]}>
        <IconBadge icon={Camera} size={58} bg={colors.sky} />
        <Text style={s.dropTitle}>{busy ? 'جارٍ الإرسال…' : 'اختيار صورة للتشخيص'}</Text>
        <Text style={s.dropSub}>صورة قريبة واضحة، بلا ظل قوي ولا اهتزاز</Text>
      </Pressable>
      {result && (
        <Card title="نتيجة التشخيص">
          <View style={s.badges}>
            <Badge label={`الحالة: ${result.status}`} tone="gold" />
            <Badge label={`التصنيف: ${result.category || 'غير معروف'}`} />
            <Badge label={`الثقة: ${result.confidence ?? 'لا ثقة مخترعة'}`} tone="warn" />
          </View>
          {!!result.visibleSigns && <Text style={s.body}>العلامات الظاهرة: {result.visibleSigns}</Text>}
          {!!result.nextSteps && <Text style={s.body}>{result.nextSteps}</Text>}
          {!!result.pesticide && <Text style={s.warnText}>{result.pesticide}</Text>}
        </Card>
      )}
      <SectionTitle title="قبل ما تصوّر" />
      <Card tone="soft" body="نبات واحد يملأ الإطار، إضاءة نهار، ورقة جافة، ويد ثابتة. صورة بعيدة أو مهتزة تُرفض صراحة بدل تخمين يضلّلك." />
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
  steps: { flexDirection: 'row-reverse', gap: 10 },
  step: { flex: 1, backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1,
    borderRadius: radius.lg, padding: space.md, gap: 5, alignItems: 'flex-end', ...shadowSm },
  stepNum: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.green,
    alignItems: 'center', justifyContent: 'center' },
  stepNumText: { color: '#fff', fontWeight: '800', fontSize: 15, fontFamily: font.semibold },
  stepTitle: { fontSize: 16, fontFamily: font.semibold, fontWeight: '800', color: colors.ink },
  stepBody: { fontSize: 12.5, fontFamily: font.semibold, lineHeight: 19, color: colors.muted, textAlign: 'right' },
  drop: { alignItems: 'center', gap: 8, paddingVertical: 30, paddingHorizontal: 18,
    backgroundColor: colors.cream, borderColor: colors.green, borderWidth: 1.5,
    borderStyle: 'dashed', borderRadius: radius.lg },
  dropTitle: { fontSize: 18, fontFamily: font.semibold, fontWeight: '800', color: colors.greenDark },
  dropSub: { fontSize: 13, fontFamily: font.semibold, color: colors.muted },
  badges: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 },
  body: { fontSize: 15, fontFamily: font.semibold, lineHeight: 24, color: colors.muted, textAlign: 'right' },
  warnText: { fontSize: 14, fontFamily: font.semibold, color: colors.warn, textAlign: 'right', fontWeight: '700', lineHeight: 22 },
});
