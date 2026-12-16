import React, { useEffect, useState } from 'react';
import { Btn, Card, Chips, Field, Screen } from './common';
import { api } from '../services/api';
const tierAr: Record<string, string> = { candidate: 'مرشح اعتماد أول', priority: 'أولوية', developing: 'قيد التطوير' };
const REGIONS = [['mafraq','المفرق'],['amman','عمّان'],['irbid','إربد'],['ghor','الأغوار الوسطى'],
  ['north_ghor','الأغوار الشمالية'],['karak','الكرك'],['aqaba','العقبة'],['azraq','الأزرق']] as const;
export default function ProgramsScreen() {
  const [crops, setCrops] = useState<any[]>([]);
  const [crop, setCrop] = useState('olive'); const [region, setRegion] = useState('mafraq');
  const [track, setTrack] = useState('traditional'); const [env, setEnv] = useState('irrigated');
  const [mode, setMode] = useState('quick'); const [area, setArea] = useState('10');
  const [age, setAge] = useState('unknown'); const [soilN, setSoilN] = useState('');
  const [result, setResult] = useState<any>(null);
  useEffect(() => { api.crops().then(r => r.ok && setCrops(r.data.crops)); }, []);
  const run = async () => {
    const inputs: any = { crop, region, track, environment: env, mode,
      areaDunum: parseFloat(area) || undefined,
      treeAgeYears: age === 'unknown' ? 'unknown' : parseFloat(age),
      targetYieldKgPerDunum: 'unknown',
      soilAnalysis: mode === 'advanced' && soilN ? { N: parseFloat(soilN) } : 'unknown',
      waterAnalysisMgL: 'unknown' };
    const r = await api.recommendation(inputs);
    if (r.ok) setResult(r.data.recommendation);
  };
  const top = crops.filter(c => c.tier !== 'developing')
    .map(c => `${c.nameAr} — ${tierAr[c.tier]}`).join('\n');
  return (
    <Screen title="البرامج">
      <Card title="الاعتماد" body="لا برنامج «معتمد» دون توقيع المهندس المالك؛ الاعتماد الآن صفر، وزيتون المفرق أول مرشح قيد المراجعة. الإكثار داخل برنامج كل محصول. الوحدات لتر/كغ/دونم والبيت 45×9م." />
      <Chips value={mode} onChange={setMode} options={[
        { key: 'quick', label: 'إعداد سريع' }, { key: 'advanced', label: 'متقدم بتحاليل' }]} />
      <Chips value={crop} onChange={setCrop} options={crops.filter(c => c.tier !== 'developing')
        .map(c => ({ key: c.id || c.nameAr, label: c.nameAr }))} />
      <Chips value={region} onChange={setRegion}
        options={REGIONS.map(([key, label]) => ({ key, label }))} />
      <Chips value={track} onChange={setTrack} options={[
        { key: 'traditional', label: 'تقليدي' }, { key: 'organic', label: 'عضوي' }]} />
      <Chips value={env} onChange={setEnv} options={[
        { key: 'irrigated', label: 'مروي' }, { key: 'rainfed', label: 'بعلي' },
        { key: 'greenhouse', label: 'بيت بلاستيكي 45×9' }, { key: 'open', label: 'مكشوف' }]} />
      <Field label="المساحة (دونم)" numeric value={area} onChange={setArea} />
      <Chips value={age === 'unknown' ? 'unknown' : 'known'} onChange={k => setAge(k === 'unknown' ? 'unknown' : '10')}
        options={[{ key: 'unknown', label: 'عمر الشجرة: لا أعرف' }, { key: 'known', label: 'أعرف العمر' }]} />
      {age !== 'unknown' && <Field label="العمر (سنة)" numeric value={age} onChange={setAge} />}
      {mode === 'advanced' && <Field label="نيتروجين التربة المتاح من التحليل (كغ/دونم) — فارغ = لا أعرف"
        numeric value={soilN} onChange={setSoilN} />}
      <Btn label="احسب ميزانية العناصر" onPress={run} />
      {result && <Card title={result.label} body={
        `الثقة: ${result.confidence}\n` +
        Object.entries(result.nutrients || {}).map(([n, v]: any) =>
          v.need ? `${n}: احتياج ${v.need.min}–${v.need.max} ${v.need.unit}، متبقٍ للإضافة ${v.remainingToApply.min}–${v.remainingToApply.max} كغ/دونم${v.excess ? ' — فائض، لا إضافة' : ''}`
                 : `${n}: ${v.note}`).join('\n') +
        (result.missingData?.length ? `\nبيانات ناقصة: ${result.missingData.join('، ')}` : '') +
        (result.warnings?.length ? `\nتحذيرات: ${result.warnings.join('؛ ')}` : '')} />}
      <Card title={`المحاصيل (${crops.length || 51}) — الأولويات`} body={top || 'جارٍ الجلب…'} />
    </Screen>
  );
}
