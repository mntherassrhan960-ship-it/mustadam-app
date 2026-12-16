import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Badge, Btn, Card, Chips, FilterStep, IconBadge, Screen, SectionTitle } from './common';
import { api } from '../services/api';
import { colors, radius, shadowSm, space } from '../theme/colors';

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
        <IconBadge glyph="◎" size={58} bg={colors.sky} />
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
  steps: { flexDirection: 'row-reverse', gap: 10 },
  step: { flex: 1, backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1,
    borderRadius: radius.lg, padding: space.md, gap: 5, alignItems: 'flex-end', ...shadowSm },
  stepNum: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.green,
    alignItems: 'center', justifyContent: 'center' },
  stepNumText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  stepTitle: { fontSize: 16, fontWeight: '800', color: colors.ink },
  stepBody: { fontSize: 12.5, lineHeight: 19, color: colors.muted, textAlign: 'right' },
  drop: { alignItems: 'center', gap: 8, paddingVertical: 30, paddingHorizontal: 18,
    backgroundColor: colors.cream, borderColor: colors.green, borderWidth: 1.5,
    borderStyle: 'dashed', borderRadius: radius.lg },
  dropTitle: { fontSize: 18, fontWeight: '800', color: colors.greenDark },
  dropSub: { fontSize: 13, color: colors.muted },
  badges: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 },
  body: { fontSize: 15, lineHeight: 24, color: colors.muted, textAlign: 'right' },
  warnText: { fontSize: 14, color: colors.warn, textAlign: 'right', fontWeight: '700', lineHeight: 22 },
});
