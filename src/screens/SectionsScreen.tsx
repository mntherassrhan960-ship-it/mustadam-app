import React, { useEffect, useState } from 'react';
import { Btn, Card, Chips, Field, Screen } from './common';
import { api } from '../services/api';

// أقسام «المزيد» — مربوطة بالخادم أو لقطة موسومة؛ ما لا يعمل يُوسم لا يُزيَّن.
export const SECTIONS = [
  ['pest', 'المكافحة'], ['directory', 'الدليل'], ['donors', 'الجهات المانحة'],
  ['market', 'السوق المركزي'], ['weather', 'الطقس'], ['orchard', 'بستاني'],
  ['irrigation', 'شبكات الري'], ['calculators', 'الحاسبات'], ['ask', 'اسأل مهندس'],
  ['community', 'المجتمع'], ['ads', 'الإعلانات'], ['library', 'المكتبة'],
  ['notifications', 'الإشعارات'],
] as const;

export default function SectionScreen({ id, back }: { id: string; back: () => void }) {
  const [data, setData] = useState<any>(null);
  const [region, setRegion] = useState('mafraq');
  const [nums, setNums] = useState<Record<string, string>>({ et0: '', kc: '0.7', area: '10', eff: '90', emitters: '270', rate: '4' });
  const title = SECTIONS.find(s => s[0] === id)?.[1] || id;
  useEffect(() => { setData(null);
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
  return (
    <Screen title={title}>
      <Btn label="رجوع للمزيد" onPress={back} />
      {id === 'pest' && <Card title="بوابة التسجيل" body={data?.blocked?.join('\n') ||
        'لا مادة تُعرض كتوصية مؤكدة دون تسجيل أردني موثق وفترة أمان، حتى تصل ملصقات الشركات. الإدارة المتكاملة: رصد، مصائد، تقليم صحي، نظافة بستان.'} />}
      {(id === 'directory' || id === 'donors') && <Card title={`${data?.entities?.length ?? '…'} جهة — غير مؤكدة مباشرة من المالك بعد`}
        body={data?.entities?.map((e: any) => `${e.name} — ${e.city || ''} ${e.phone || ''}`).join('\n') || 'جارٍ الجلب…'} />}
      {id === 'market' && <Card title={`نشرة ${data?.bulletin?.bulletin_date ?? '…'}`}
        body={(data?.staleWarning ? data.staleWarning + '\n' : '') +
          (data?.items?.map((i: any) => `${i.item}: ${i.min_piasters}–${i.max_piasters} قرش/كغ`).join('\n') || 'جارٍ الجلب…')} />}
      {id === 'weather' && <>
        <Chips value={region} onChange={setRegion} options={[
          { key: 'mafraq', label: 'المفرق' }, { key: 'amman', label: 'عمّان' },
          { key: 'irbid', label: 'إربد' }, { key: 'ghor', label: 'الأغوار الوسطى' },
          { key: 'aqaba', label: 'العقبة' }, { key: 'azraq', label: 'الأزرق' }]} />
        <Card title="طقس حي وET0" body={data?.days?.length
          ? data.days.map((d: any) => `${d.date}: ${d.tempMinC}–${d.tempMaxC}°م، مطر ${d.rainMm}مم، رياح ${d.windMaxKmh}كم/س، ET0 ${d.et0Mm ?? 'غير متاح'}مم`).join('\n') +
            `\nالمصدر: ${data.source}`
          : (data?.source || 'جارٍ الجلب…')} />
        {!!data?.alerts?.length && <Card title="تنبيهات" body={data.alerts.map((a: any) => `${a.title}: ${a.body}`).join('\n')} />}
      </>}
      {id === 'orchard' && <Card title="بستاني" body="سجّل بستانك (محصول، منطقة، مساحة بالدونم، صنف، تاريخ زراعة، تربة، نظام ري) وسجلات تقليم وتسميد ورش وحصاد. الحفظ على الخادم بعد تسجيل الدخول؛ في المعاينة بلا خادم لا يُحفظ شيء." />}
      {id === 'irrigation' && <Card title="شبكات الري" body="تنقيط ورشاشات وري سطحي: مكونات (مضخة، فلاتر، خطوط رئيسية وفرعية، نقاطات)، تصميم قطاعات، وحساب تصرف القطاع Q = عدد النقاطات × تصرف النقاطة. جرّبها في الحاسبات." />}
      {id === 'calculators' && <>
        <Field label="ET0 (مم/يوم) من الطقس" numeric value={nums.et0} onChange={v => setNums({ ...nums, et0: v })} />
        <Field label="Kc معامل المحصول" numeric value={nums.kc} onChange={v => setNums({ ...nums, kc: v })} />
        <Field label="المساحة (دونم)" numeric value={nums.area} onChange={v => setNums({ ...nums, area: v })} />
        <Field label="كفاءة الري %" numeric value={nums.eff} onChange={v => setNums({ ...nums, eff: v })} />
        <Field label="عدد النقاطات بالقطاع" numeric value={nums.emitters} onChange={v => setNums({ ...nums, emitters: v })} />
        <Field label="تصرف النقاطة (لتر/ساعة)" numeric value={nums.rate} onChange={v => setNums({ ...nums, rate: v })} />
        <Card title="النتيجة" body={`ETc = ET0 × Kc = ${etc.toFixed(2)} مم/يوم\nحجم الري ≈ ${Math.round(vol).toLocaleString('ar')} لتر/يوم\nتصرف القطاع Q = ${q.toLocaleString('ar')} لتر/ساعة\nأرقام حسابية من مدخلاتك، تُضبط بالتربة والمرحلة وتحليل الماء.`} />
      </>}
      {id === 'ask' && <Card title="اسأل مهندس" body="اكتب سؤالك مع المحصول والمنطقة بعد تسجيل الدخول، ويجيب المهندس المالك. لا إجابة آلية مخترعة، ولا جرعة مبيد إلا من ملصق مسجل." />}
      {id === 'community' && <Card title="المجتمع" body={data?.posts?.length
        ? data.posts.map((p: any) => `${p.title}\n${p.body}`).join('\n—\n') : (data?.note || 'جارٍ الجلب…')} />}
      {id === 'ads' && <Card title="الإعلانات" body={data?.ads?.length
        ? data.ads.map((a: any) => `${a.title} — ${a.price_jd ?? ''} دينار\n${a.body}`).join('\n—\n') : (data?.note || 'جارٍ الجلب…')} />}
      {id === 'library' && <Card title="المكتبة" body={data?.items?.length
        ? data.items.map((i: any) => i.title).join('\n') : (data?.note || 'جارٍ الجلب…')} />}
      {id === 'notifications' && <Card title="الإشعارات" body="صقيع وحر ورياح لمنطقتك وتغيّر أسعار أصناف السوق التي تختارها، بتشغيل/إيقاف لكل نوع من إعدادات الخادم بعد تسجيل الدخول. داخل التطبيق فقط حتى حسابات المطور والدفع الفعلي." />}
    </Screen>
  );
}
