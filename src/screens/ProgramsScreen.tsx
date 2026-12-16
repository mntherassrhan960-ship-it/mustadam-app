import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { cropImage } from '../cropImages';
import { Badge, Btn, Card, Chips, Field, FilterStep, Loading, Screen, SectionTitle } from './common';
import { api } from '../services/api';
import { REGIONS17, regionByKey } from '../services/weather';
import { NEEDS, OFFICIAL_SOURCES_NOTE, REGION_RAIN, programSections } from '../data/programContent';
import { colors, font, radius, shadowSm, space } from '../theme/colors';

const tierAr: Record<string, string> = { candidate: 'مرشح اعتماد أول', priority: 'أولوية', developing: 'قيد التطوير' };
const REGIONS = REGIONS17.map(r => [r.key, r.nameAr] as const);
// إكثار عام داخل برنامج كل محصول — إرشاد عام يختلف بالصنف والأصل، لا توصية معتمدة.
const PROPAGATION: Record<string, string> = {
  olive: 'عُقل خشبية/نصف خشبية وتطعيم على أصل بذري مرّ، بأواخر الشتاء وبداية الربيع.',
  citrus: 'تطعيم على أصول مناسبة (نارنج/فولكامريانا) من مشتل موثوق، لا بذور للإنتاج.',
  grapes: 'عُقل خشبية ساكنة تُزرع أواخر الشتاء، أو تطعيم على أصل مقاوم.',
  datepalm: 'فسائل من الأم بعمر مناسب، لا بذور للحفاظ على الصنف.',
  apple: 'تطعيم على أصل مقزّم أو نصف مقزّم حسب كثافة الزراعة.',
  tomato: 'بذور ثم شتلات بصواني، تُنقل بعمر 4–5 أسابيع.',
  cucumber: 'بذور مباشرة أو شتلات، بحرارة تربة دافئة.',
  potato: 'درنات تقاوي معتمدة خالية من الأمراض، لا بذور حقيقية للإنتاج.',
  onion: 'بذور لمشتل ثم شتل، أو فصوص/بصيلات حسب الموسم.',
  pepper: 'بذور ثم شتلات، أبطأ نمواً من البندورة فتحتاج مشتلاً أبكر.',
  eggplant: 'بذور ثم شتلات بعمر 6–8 أسابيع.',
  watermelon: 'بذور أو شتلات مطعّمة على أصل قرعي لمقاومة ذبول التربة.',
};
const cropGlyph = (c: any) => c.kind === 'tree' ? '♣' : '✿';
const cropBg = (c: any) => c.tier === 'candidate' ? '#f7ecd2' : c.kind === 'tree' ? colors.greenSoft : colors.sky;

export default function ProgramsScreen() {
  const [crops, setCrops] = useState<any[]>([]);
  const [crop, setCrop] = useState('olive'); const [region, setRegion] = useState('mafraq');
  const [track, setTrack] = useState('traditional'); const [env, setEnv] = useState('irrigated');
  const [mode, setMode] = useState('quick'); const [area, setArea] = useState('10');
  const [age, setAge] = useState('unknown'); const [soilN, setSoilN] = useState('');
  const [result, setResult] = useState<any>(null); const [busy, setBusy] = useState(false);
  useEffect(() => { api.crops().then(r => r.ok && setCrops(r.data.crops)); }, []);
  const selected = crops.find(c => (c.id || c.nameAr) === crop);
  const run = async () => {
    setBusy(true);
    const r = await api.recommendation({ crop, region, track, environment: env, mode,
      areaDunum: parseFloat(area) || undefined,
      treeAgeYears: age === 'unknown' ? 'unknown' : parseFloat(age),
      targetYieldKgPerDunum: 'unknown',
      soilAnalysis: mode === 'advanced' && soilN ? { N: parseFloat(soilN) } : 'unknown',
      waterAnalysisMgL: 'unknown' });
    if (r.ok && Object.keys(r.data.recommendation?.nutrients || {}).length) setResult(r.data.recommendation);
    else {
      const needs = NEEDS[crop];
      setResult({ label: 'إرشادي غير معتمد — حساب محلي من نطاقات موثقة المرجع',
        confidence: needs ? 'متوسطة — نطاق نظري بلا تحاليل مزرعتك' : 'منخفضة — قيم الاحتياج غير موثقة بعد',
        nutrients: needs ? Object.fromEntries(Object.entries(needs).map(([n, v]) => [n,
          { need: { min: v.min, max: v.max, unit: v.unit },
            remainingToApply: { min: v.min, max: v.max } }]))
          : { N: { note: 'غير موثق بعد — لا رقم مخترع' }, P: { note: 'غير موثق بعد' }, K: { note: 'غير موثق بعد' } },
        missingData: ['تحليل تربة وماء مزرعتك', 'توقيع المهندس المالك للاعتماد'],
        warnings: ['خصم مساهمات التربة والماء والعضوي قبل أي إضافة'] });
    }
    setBusy(false);
  };
  const visible = crops;
  return (
    <Screen title="البرامج" subtitle="فلترة متسلسلة خطوة خطوة، وميزانية عناصر بنطاقات مشروطة">
      <Card tone="warn" title="حالة الاعتماد">
        <Text style={s.body}>لا برنامج «معتمد» دون توقيع المهندس المالك؛ الاعتماد الآن صفر،
          وزيتون المفرق أول مرشح قيد المراجعة. الوحدات لتر/كغ/دونم والبيت البلاستيكي 45×9م.</Text>
        <Badge label="إرشادي غير معتمد" tone="warn" />
      </Card>

      <FilterStep step={1} label="نوع الإعداد">
        <Chips value={mode} onChange={setMode} options={[
          { key: 'quick', label: 'إعداد سريع' }, { key: 'advanced', label: 'متقدم بتحاليل' }]} />
      </FilterStep>

      <FilterStep step={2} label={`المحصول — كل المحاصيل (${visible.length || '…'} من ${crops.length || 51})`}>
        {visible.length ? (
          <View style={s.cropGrid}>
            {visible.map(c => {
              const key = c.id || c.nameAr; const on = crop === key;
              return (
                <Pressable key={key} onPress={() => setCrop(key)}
                  style={({ pressed }) => [s.cropCard, on && s.cropOn, pressed && { transform: [{ scale: 0.97 }] }]}>
                  <View style={s.cropArt}>
                    <Image source={cropImage(key)} style={s.cropImg} resizeMode="cover" />
                    {on && <View style={s.check}><Text style={s.checkText}>✓</Text></View>}
                  </View>
                  <Text style={[s.cropName, on && { color: colors.greenDark }]}>{c.nameAr}</Text>
                  <Badge label={tierAr[c.tier] || c.tier} tone={c.tier === 'candidate' ? 'gold' : 'soft'} />
                </Pressable>
              );
            })}
          </View>
        ) : <Loading label="جارٍ جلب المحاصيل…" />}
        <Text style={s.hint}>كل محصول له برنامج كامل أدناه؛ الأولويات ببيانات موثقة أكثر، والباقي إرشاد عام موسوم حتى يُوثَّق ويُعتمد.</Text>
      </FilterStep>

      <FilterStep step={3} label="المنطقة الأردنية">
        <Chips value={region} onChange={setRegion}
          options={REGIONS.map(([key, label]) => ({ key, label }))} />
      </FilterStep>
      <FilterStep step={4} label="المسار والبيئة">
        <Chips value={track} onChange={setTrack} options={[
          { key: 'traditional', label: 'تقليدي' }, { key: 'organic', label: 'عضوي' }]} />
        <Chips value={env} onChange={setEnv} options={[
          { key: 'irrigated', label: 'مروي' }, { key: 'rainfed', label: 'بعلي' },
          { key: 'greenhouse', label: 'بيت بلاستيكي 45×9' }, { key: 'open', label: 'مكشوف' }]} />
      </FilterStep>
      <FilterStep step={5} label="بيانات المزرعة">
        <Field label="المساحة (دونم)" numeric value={area} onChange={setArea} />
        <Chips value={age === 'unknown' ? 'unknown' : 'known'}
          onChange={k => setAge(k === 'unknown' ? 'unknown' : '10')}
          options={[{ key: 'unknown', label: 'عمر الشجرة: لا أعرف' }, { key: 'known', label: 'أعرف العمر' }]} />
        {age !== 'unknown' && <Field label="العمر (سنة)" numeric value={age} onChange={setAge} />}
        {mode === 'advanced' && <Field numeric value={soilN} onChange={setSoilN}
          label="نيتروجين التربة المتاح من التحليل (كغ/دونم) — فارغ = لا أعرف" />}
      </FilterStep>

      <Btn label={busy ? 'جارٍ الحساب…' : 'احسب ميزانية العناصر'} onPress={run} />

      {result && (
        <Card title={result.label}>
          <Badge label={`الثقة: ${result.confidence}`} tone="warn" />
          {Object.entries(result.nutrients || {}).map(([n, v]: any) => (
            <View key={n} style={s.nutRow}>
              <Text style={s.nutName}>{n}</Text>
              <Text style={s.nutVal}>{v.need
                ? `احتياج ${v.need.min}–${v.need.max} ${v.need.unit}، متبقٍ للإضافة ${v.remainingToApply.min}–${v.remainingToApply.max} كغ/دونم${v.excess ? ' — فائض، لا إضافة' : ''}`
                : v.note}</Text>
            </View>
          ))}
          {!!result.missingData?.length &&
            <Text style={s.warnText}>بيانات ناقصة: {result.missingData.join('، ')}</Text>}
          {!!result.warnings?.length &&
            <Text style={s.warnText}>تحذيرات: {result.warnings.join('؛ ')}</Text>}
        </Card>
      )}

      <SectionTitle title={`برنامج ${selected?.nameAr || 'المحصول'} الكامل — ${regionByKey(region).nameAr}`} />
      <Text style={s.hint}>{OFFICIAL_SOURCES_NOTE}</Text>
      {selected && programSections(selected, regionByKey(region).nameAr, track, env, REGION_RAIN[region]).map(sec => (
        <Card key={sec.title} title={sec.title}><Text style={s.body}>{sec.body}</Text></Card>
      ))}
      <SectionTitle title={`إكثار ${selected?.nameAr || 'المحصول'}`} />
      <Card tone="soft">
        <Text style={s.body}>{PROPAGATION[crop] ||
          'طريقة الإكثار تُوثَّق داخل برنامج هذا المحصول قبل الاعتماد، ولا تُخترع هنا.'}</Text>
        <Text style={s.hint}>إرشاد عام يختلف بالصنف والأصل والمنطقة — لا يُذكر أي مشتل بالاسم.</Text>
      </Card>
    </Screen>
  );
}
const s = StyleSheet.create({
  body: { fontSize: 15, fontFamily: font.semibold, lineHeight: 24, color: colors.muted, textAlign: 'right' },
  hint: { fontSize: 12.5, fontFamily: font.semibold, color: colors.faint, textAlign: 'right', lineHeight: 19 },
  warnText: { fontSize: 13.5, fontFamily: font.semibold, color: colors.warn, textAlign: 'right', lineHeight: 21, fontWeight: '600' },
  cropGrid: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 10 },
  cropCard: { width: '31.5%', backgroundColor: colors.cream, borderColor: colors.border, borderWidth: 1,
    borderRadius: radius.md, padding: 8, gap: 6, alignItems: 'center', ...shadowSm },
  cropOn: { borderColor: colors.green, borderWidth: 2, backgroundColor: colors.greenSoft },
  cropArt: { width: '100%', height: 78, borderRadius: radius.sm, overflow: 'hidden', backgroundColor: colors.greenSoft },
  cropImg: { width: '100%', height: '100%' },
  cropGlyph: { fontSize: 30, fontFamily: font.semibold, color: colors.greenDark },
  check: { position: 'absolute', top: 5, left: 5, width: 20, height: 20, borderRadius: 10,
    backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center' },
  checkText: { color: '#fff', fontSize: 12, fontFamily: font.semibold, fontWeight: '800' },
  cropName: { fontSize: 14.5, fontFamily: font.semibold, fontWeight: '800', color: colors.ink, textAlign: 'center' },
  nutRow: { flexDirection: 'row-reverse', gap: 10, paddingVertical: 7,
    borderBottomWidth: 1, borderBottomColor: colors.border },
  nutName: { width: 34, fontSize: 16, fontFamily: font.semibold, fontWeight: '800', color: colors.greenDark, textAlign: 'center' },
  nutVal: { flex: 1, fontSize: 14.5, fontFamily: font.semibold, lineHeight: 22, color: colors.ink, textAlign: 'right' },
});
