// خدمة رؤية التشخيص: لا تعمل إلا بمفتاح بيئة فعلي يضعه المالك عند الاستضافة.
// دون مفتاح ترجع «غير مربوط» صراحة — لا تصنيف ولا ثقة مخترعة ولا مبيد مسمى.
export function visionConfigured() {
  return Boolean(process.env.VISION_API_KEY && process.env.VISION_API_URL);
}
export async function analyzeImage({ imageBase64, crop, region, track, plantAge }) {
  if (!visionConfigured())
    return { status: 'vision_not_connected', category: 'unknown', confidence: null,
      visibleSigns: 'لا علامات مقروءة آلياً بعد — خدمة الرؤية غير مربوطة (VISION_API_KEY/VISION_API_URL غير مضبوطة)',
      nextSteps: 'الصورة محفوظة كتقرير. صوّر ورقة قريبة بإضاءة نهارية واذكر الأعراض، وراجع مهندساً عند الانتشار السريع.' };
  const r = await fetch(process.env.VISION_API_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json',
      authorization: `Bearer ${process.env.VISION_API_KEY}` },
    body: JSON.stringify({ imageBase64, crop, region, track, plantAge,
      instruction: 'صنّف المشكلة (فطرية/بكتيرية/فيروسية/آفة/عناكب/نيماتودا/نقص عنصر/فيزيولوجية/تقليم/غير معروف) مع ثقة رقمية وعلامات ظاهرة وخطوات تالية. لا تسمِّ أي مبيد. ارفض الجزم إن كانت الصورة غير واضحة.' }),
  });
  if (!r.ok) throw new Error(`خدمة الرؤية ردت ${r.status}`);
  const d = await r.json();
  // تحقق صارم من الشكل؛ أي نقص = غير معروف بلا جزم.
  const ok = typeof d.category === 'string' && typeof d.confidence === 'number'
    && d.confidence >= 0 && d.confidence <= 1 && typeof d.visibleSigns === 'string';
  if (!ok) return { status: 'vision_unclear', category: 'unknown', confidence: null,
    visibleSigns: 'رد خدمة الرؤية غير مكتمل — لا جزم',
    nextSteps: 'أعد التصوير بوضوح وراجع مهندساً عند الانتشار السريع.' };
  return { status: 'analyzed', category: d.category, confidence: d.confidence,
    visibleSigns: d.visibleSigns,
    nextSteps: typeof d.nextSteps === 'string' ? d.nextSteps : 'راجع مهندساً قبل أي مكافحة.' };
}
