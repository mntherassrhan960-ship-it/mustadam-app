// خدمة رؤية التشخيص «مستدام» — بروتوكول ثقة عالية بلا تزوير.
// تعمل فقط بمفتاح بيئة فعلي يضعه المالك عند الاستضافة: GEMINI_API_KEY (Google Gemini،
// الخيار المعتمد) أو بديل عام VISION_API_URL/VISION_API_KEY. لا مفتاح في الكود أبداً.
// دون مفتاح ترجع «غير مربوط» صراحة — لا تصنيف ولا ثقة مخترعة ولا مبيد مسمى.
// الثقة لا تُعرض «عالية» إلا بعلامات واضحة متعددة واتساق مع الصنف والسياق وصور كافية؛
// سقف الثقة يُحسب هنا من الأدلة فلا تستطيع الخدمة تضخيمها، وعند الغموض يُطلب المزيد.

export const CATEGORIES = ['fungal', 'bacterial', 'viral', 'pest', 'mite', 'nematode',
  'nutrient_deficiency', 'physiological', 'pruning', 'healthy', 'unknown'];
export const CATEGORY_AR = { fungal: 'فطري', bacterial: 'بكتيري', viral: 'فيروسي',
  pest: 'آفة حشرية', mite: 'عناكب', nematode: 'نيماتودا',
  nutrient_deficiency: 'نقص عناصر', physiological: 'فسيولوجي/بيئي',
  pruning: 'تقليم/تربية', healthy: 'سليم ظاهرياً', unknown: 'غير معروف' };
export const IMAGE_ROLES = ['leaf_close', 'whole_plant', 'fruit_root'];
export const ROLE_AR = { leaf_close: 'ورقة قريبة', whole_plant: 'النبات كاملاً',
  fruit_root: 'ثمرة/جذر' };

export function visionProvider() {
  if (process.env.GEMINI_API_KEY) return 'gemini';
  if (process.env.VISION_API_KEY && process.env.VISION_API_URL) return 'generic';
  return null;
}
export function visionConfigured() { return visionProvider() !== null; }
// نموذج Flash بصري؛ الافتراضي موثق في وثائق Gemini (متعدد الوسائط + JSON منظم)
// وقابل للتبديل من بيئة الاستضافة دون تعديل كود عند تغير النماذج/الطبقة المجانية.
export const geminiModel = () => process.env.GEMINI_MODEL || 'gemini-3.8-flash';
export const GEMINI_ENDPOINT = (model) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

const mimeOf = (b64) => { const m = String(b64 || '').match(/^data:(image\/[a-z0-9.+-]+);base64,/i);
  return m ? m[1].toLowerCase() : 'image/jpeg'; };
const stripDataUri = (b64) => String(b64 || '').replace(/^data:[^,]+,/, '');

// مخطط JSON منظم لرد Gemini (نفس حقول validateVisionResponse).
export const GEMINI_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    category: { type: 'STRING', enum: CATEGORIES },
    confidence: { type: 'NUMBER' },
    visibleSigns: { type: 'ARRAY', items: { type: 'STRING' } },
    differential: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
      category: { type: 'STRING', enum: CATEGORIES }, reason: { type: 'STRING' } },
      required: ['category', 'reason'] } },
    consistentWithContext: { type: 'BOOLEAN' },
    needsMoreInfo: { type: 'BOOLEAN' },
    requestedInfo: { type: 'ARRAY', items: { type: 'STRING' } },
    nextSteps: { type: 'STRING' },
  },
  required: ['category', 'confidence', 'visibleSigns', 'differential',
    'consistentWithContext', 'needsMoreInfo', 'requestedInfo', 'nextSteps'],
};

export function buildGeminiRequest(ctx) {
  const context = { crop: ctx.crop, variety: ctx.variety || null, region: ctx.region,
    plantAge: ctx.plantAge || null, track: ctx.track, symptoms: ctx.symptoms || null,
    imageRoles: (ctx.images || []).slice(0, 3).map(im => ROLE_AR[im.role] || im.role) };
  const parts = [{ text: `${VISION_INSTRUCTION}\nالسياق: ${JSON.stringify(context)}\n` +
    'أجب بالعربية في النصوص، والتصنيف بالقيمة الإنجليزية من القائمة فقط.' }];
  for (const im of (ctx.images || []).slice(0, 3))
    parts.push({ inlineData: { mimeType: mimeOf(im.imageBase64), data: stripDataUri(im.imageBase64) } });
  return { contents: [{ role: 'user', parts }],
    generationConfig: { temperature: 0.2, responseMimeType: 'application/json',
      responseSchema: GEMINI_RESPONSE_SCHEMA } };
}

// استخراج JSON من رد Gemini؛ أي شكل آخر = null فيُرفض الجزم في التحقق.
export function parseGeminiResponse(d) {
  const text = d?.candidates?.[0]?.content?.parts
    ?.filter(p => typeof p.text === 'string').map(p => p.text).join('').trim();
  if (!text) return null;
  try { return JSON.parse(text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')); }
  catch { return null; }
}

// فحص جودة الصور قبل أي تحليل: عدد، أدوار، حجم، أبعاد إن أُرسلت.
export function assessImages(images) {
  const list = Array.isArray(images) ? images.slice(0, 3) : [];
  const issues = [];
  if (!list.length) issues.push('لا صورة مرفقة');
  const roles = new Set();
  list.forEach((im, i) => {
    if (!IMAGE_ROLES.includes(im.role)) issues.push(`صورة ${i + 1}: دور غير محدد`);
    else roles.add(im.role);
    const bytes = im.bytes ?? (im.imageBase64
      ? Buffer.from(String(im.imageBase64).replace(/^data:[^,]+,/, ''), 'base64').length : 0);
    if (bytes < 20000) issues.push(`صورة ${i + 1}: صغيرة/غير واضحة (${bytes} بايت)`);
    if (im.width && im.height && Math.min(im.width, im.height) < 480)
      issues.push(`صورة ${i + 1}: دقة منخفضة (${im.width}×${im.height})`);
  });
  if (list.length && !roles.has('leaf_close')) issues.push('تنقص صورة ورقة قريبة تملأ الإطار');
  if (list.length === 1) issues.push('صورة واحدة فقط — صورة النبات كاملاً ترفع الثقة');
  return { count: list.length, roles: [...roles], issues,
    usable: list.length > 0 && !issues.some(x => x.includes('صغيرة') || x.includes('لا صورة')) };
}

// سقف ثقة من الأدلة: لا «عالية» (≥0.8) إلا بصورتين+ وعلامتين+ وسياق متسق وتفريقي مذكور.
export function confidenceCap({ imageCount, signsCount, consistent, hasDifferential, qualityIssues }) {
  let cap = 0.55;
  if (imageCount >= 2) cap += 0.15;
  if (imageCount >= 3) cap += 0.05;
  if (signsCount >= 2) cap += 0.1;
  if (signsCount >= 3) cap += 0.05;
  if (consistent === true) cap += 0.05;
  if (hasDifferential) cap += 0.05;
  if (qualityIssues > 0) cap -= 0.1;
  return Math.max(0.3, Math.min(0.95, Math.round(cap * 100) / 100));
}
export const confidenceLabel = (c) => c == null ? null
  : c >= 0.8 ? 'عالية' : c >= 0.6 ? 'متوسطة' : 'منخفضة';

const strArr = (x) => Array.isArray(x)
  ? x.filter(s => typeof s === 'string' && s.trim()).map(s => s.trim()).slice(0, 8) : [];

// تحقق صارم من رد خدمة الرؤية + تطبيق سقف الثقة. أي نقص = غير معروف بلا جزم.
export function validateVisionResponse(d, ctx = {}) {
  const unclear = (why) => ({ status: 'vision_unclear', category: 'unknown',
    categoryAr: CATEGORY_AR.unknown, confidence: null, confidenceLabel: null,
    visibleSigns: [], differential: [], needsMoreInfo: true,
    requestedInfo: ['صورة ورقة قريبة واضحة بإضاءة نهارية', 'صورة النبات كاملاً',
      'وصف الأعراض: متى بدأت وهل تنتشر'],
    nextSteps: `رد خدمة الرؤية غير مكتمل (${why}) — لا جزم. أعد التصوير وراجع مهندساً عند الانتشار السريع.` });
  if (!d || typeof d !== 'object') return unclear('لا رد');
  if (!CATEGORIES.includes(d.category) || d.category === 'unknown') return unclear('تصنيف غائب/غير معروف');
  if (typeof d.confidence !== 'number' || d.confidence < 0 || d.confidence > 1)
    return unclear('ثقة رقمية غائبة');
  const signs = strArr(d.visibleSigns);
  if (!signs.length) return unclear('لا علامات بصرية مذكورة');
  const differential = (Array.isArray(d.differential) ? d.differential : [])
    .filter(x => x && CATEGORIES.includes(x.category) && typeof x.reason === 'string' && x.reason.trim())
    .map(x => ({ category: x.category, categoryAr: CATEGORY_AR[x.category], reason: x.reason.trim() }))
    .slice(0, 4);
  const quality = assessImages(ctx.images || []);
  const cap = confidenceCap({ imageCount: quality.count, signsCount: signs.length,
    consistent: d.consistentWithContext === true, hasDifferential: differential.length > 0,
    qualityIssues: quality.issues.length });
  const confidence = Math.min(d.confidence, cap);
  const requestedInfo = strArr(d.requestedInfo);
  const needsMoreInfo = d.needsMoreInfo === true || confidence < 0.6;
  if (needsMoreInfo && !requestedInfo.length)
    requestedInfo.push('صورة إضافية: النبات كاملاً وثمرة/جذر عند الحاجة',
      'معلومة إضافية: عمر النبات ومتى بدأت الأعراض وهل تنتشر');
  return {
    status: needsMoreInfo ? 'needs_more_info' : 'analyzed',
    category: d.category, categoryAr: CATEGORY_AR[d.category],
    confidence: Math.round(confidence * 100) / 100,
    confidenceLabel: confidenceLabel(confidence),
    confidenceCapped: d.confidence > cap
      ? `خفّضنا ثقة الخدمة (${d.confidence}) إلى ${confidence} لأن الأدلة الحالية لا تدعم أعلى — صور/علامات أكثر ترفعها`
      : null,
    visibleSigns: signs, differential,
    consistentWithContext: d.consistentWithContext === true,
    needsMoreInfo, requestedInfo,
    imageQuality: quality,
    nextSteps: typeof d.nextSteps === 'string' && d.nextSteps.trim() ? d.nextSteps.trim()
      : 'راجع مهندساً قبل أي مكافحة؛ المادة الفعالة المرجعية وفترة أمانها الموثقة فقط، وملصق المنتج الأردني المسجل هو الحاكم.',
  };
}

export const VISION_INSTRUCTION = [
  'أنت محلل تشخيص نباتي. حلّل الصور المرفقة (حتى 3: ورقة قريبة، النبات كاملاً، ثمرة/جذر)',
  'مع سياق المحصول والصنف والمنطقة الأردنية والعمر والمسار والأعراض المكتوبة.',
  'أعد JSON فقط بالشكل: {"category":"fungal|bacterial|viral|pest|mite|nematode|nutrient_deficiency|physiological|pruning|healthy|unknown",',
  '"confidence":0..1,"visibleSigns":["علامات بصرية محددة تراها فعلاً"],',
  '"differential":[{"category":"...","reason":"لماذا يُستبعد أو يبقى محتملاً"}],',
  '"consistentWithContext":true|false,"needsMoreInfo":true|false,',
  '"requestedInfo":["صورة/معلومة محددة تنقصك"],"nextSteps":"خطوات آمنة"}',
  'قواعد صارمة: لا تسمِّ أي مبيد أو اسماً تجارياً ولا جرعة؛ المادة الفعالة المرجعية وفترة',
  'الأمان الموثقة فقط إن لزم، وملصق المنتج الأردني المسجل هو الحاكم قبل القطف.',
  'لا ترفع الثقة فوق ما تدعمه العلامات الظاهرة فعلاً؛ عند الغموض اجعل needsMoreInfo=true',
  'واطلب الصورة/المعلومة الناقصة بدل جواب قطعي. فرّق صراحة بين فطري/بكتيري/آفة/نقص عناصر/فسيولوجي.',
].join(' ');

// fetchImpl قابل للحقن للاختبار بمحاكاة دون مفتاح حقيقي.
export async function analyzeImages(ctx, fetchImpl = fetch) {
  const quality = assessImages(ctx.images || []);
  if (!quality.usable)
    return { status: 'image_too_small_or_unclear', category: 'unknown',
      categoryAr: CATEGORY_AR.unknown, confidence: null, confidenceLabel: null,
      visibleSigns: [], differential: [], needsMoreInfo: true, imageQuality: quality,
      requestedInfo: ['ورقة قريبة تملأ الإطار بإضاءة نهارية ويد ثابتة',
        'النبات كاملاً من مسافة تظهر توزيع الأعراض'],
      nextSteps: 'الصورة غير كافية للجزم: ' + quality.issues.join('؛ ') };
  if (!visionConfigured())
    return { status: 'vision_not_connected', category: 'unknown',
      categoryAr: CATEGORY_AR.unknown, confidence: null, confidenceLabel: null,
      visibleSigns: [], differential: [], needsMoreInfo: false, imageQuality: quality,
      requestedInfo: [],
      nextSteps: 'التحليل البصري غير مربوط بعد (لا GEMINI_API_KEY في بيئة الاستضافة) — الصور والسياق محفوظة كتقرير بلا نتيجة مخترعة. راجع مهندساً عند الانتشار السريع، ولا مادة مكافحة دون تسجيل أردني موثق وفترة أمان.' };
  if (visionProvider() === 'gemini') {
    const model = geminiModel();
    const r = await fetchImpl(GEMINI_ENDPOINT(model), {
      method: 'POST',
      headers: { 'content-type': 'application/json',
        'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify(buildGeminiRequest(ctx)),
    });
    if (r.status === 429) throw new Error('Gemini: تجاوز حد معدل الطبقة المجانية (429) — أعد المحاولة بعد قليل');
    if (!r.ok) throw new Error(`Gemini رد ${r.status}`);
    return { ...validateVisionResponse(parseGeminiResponse(await r.json()), ctx),
      provider: 'gemini', model };
  }
  const r = await fetchImpl(process.env.VISION_API_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json',
      authorization: `Bearer ${process.env.VISION_API_KEY}` },
    body: JSON.stringify({
      images: (ctx.images || []).slice(0, 3).map(im => ({ role: im.role, imageBase64: im.imageBase64 })),
      crop: ctx.crop, variety: ctx.variety || null, region: ctx.region,
      plantAge: ctx.plantAge || null, track: ctx.track, symptoms: ctx.symptoms || null,
      instruction: VISION_INSTRUCTION }),
  });
  if (!r.ok) throw new Error(`خدمة الرؤية ردت ${r.status}`);
  return { ...validateVisionResponse(await r.json(), ctx), provider: 'generic' };
}

// توافق خلفي: صورة واحدة = ورقة قريبة.
export async function analyzeImage({ imageBase64, ...rest }, fetchImpl) {
  return analyzeImages({ ...rest, images: [{ role: 'leaf_close', imageBase64 }] }, fetchImpl);
}
