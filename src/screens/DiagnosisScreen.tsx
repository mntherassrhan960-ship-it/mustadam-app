import React, { useState } from 'react';
import { Platform } from 'react-native';
import { Btn, Card, Chips, Screen } from './common';
import { api } from '../services/api';
export default function DiagnosisScreen() {
  const [crop, setCrop] = useState('olive'); const [track, setTrack] = useState('traditional');
  const [result, setResult] = useState<any>(null);
  const pick = () => {
    if (Platform.OS !== 'web') { setResult({ status: 'camera_in_native_build',
      nextSteps: 'الكاميرا والمعرض يعملان في نسخة المتجر؛ في المعاينة اختر صورة من المتصفح.',
      pesticide: 'لا مادة مسماة — بوابة التسجيل الموثق' }); return; }
    const input = document.createElement('input');
    input.type = 'file'; input.accept = 'image/*';
    input.onchange = () => { const f = input.files?.[0]; if (!f) return;
      const reader = new FileReader();
      reader.onload = async () => {
        const r = await api.diagnose({ crop, region: 'mafraq', track, imageBase64: reader.result });
        if (r.ok) setResult(r.data);
      };
      reader.readAsDataURL(f); };
    input.click();
  };
  return (
    <Screen title="التشخيص">
      <Card title="تشخيص بالصورة" body="صوّر ورقة أو ثمرة أو جذراً تملأ الإطار بإضاءة نهارية. النتيجة تصنيف وثقة وعلامات ظاهرة وخطوات إضافية عند الغموض، ورفض للجزم من صورة غير واضحة. لا تُسمّى أي مادة مكافحة دون تسجيل أردني موثق وفترة أمان." />
      <Chips value={crop} onChange={setCrop} options={[
        { key: 'olive', label: 'زيتون' }, { key: 'tomato', label: 'بندورة' },
        { key: 'cucumber', label: 'خيار' }, { key: 'citrus', label: 'حمضيات' }]} />
      <Chips value={track} onChange={setTrack} options={[
        { key: 'traditional', label: 'تقليدي' }, { key: 'organic', label: 'عضوي' }]} />
      <Btn label="اختيار صورة للتشخيص" onPress={pick} />
      {result && <Card title={`الحالة: ${result.status}`} body={
        `التصنيف: ${result.category || 'غير معروف'} — الثقة: ${result.confidence ?? 'لا ثقة مخترعة'}\n` +
        `${result.visibleSigns || ''}\n${result.nextSteps || ''}\n${result.pesticide || ''}`} />}
    </Screen>
  );
}
