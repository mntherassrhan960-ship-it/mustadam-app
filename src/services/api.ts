// طبقة خدمات «مستدام»: خادم عند ضبط EXPO_PUBLIC_API_BASE_URL، وإلا لقطة
// معاينة موسومة التاريخ — لا بيانات وهمية، وما يحتاج خادماً يُوسم صراحة.
import { SNAPSHOT } from './snapshot';
import { fetchLiveWeather } from './weather';
export const API_BASE_URL: string | null = process.env.EXPO_PUBLIC_API_BASE_URL || null;
export type ServiceResult<T> = { ok: true; data: T; live: boolean }
  | { ok: false; reason: 'not_connected' | 'error'; message: string };
async function get<T>(path: string, fallback: () => T): Promise<ServiceResult<T>> {
  if (!API_BASE_URL) return { ok: true, data: fallback(), live: false };
  try {
    const res = await fetch(`${API_BASE_URL}${path}`);
    if (!res.ok) return { ok: false, reason: 'error', message: `HTTP ${res.status}` };
    return { ok: true, data: (await res.json()) as T, live: true };
  } catch { return { ok: true, data: fallback(), live: false }; }
}
async function post<T>(path: string, body: any, offline: () => T): Promise<ServiceResult<T>> {
  if (!API_BASE_URL) return { ok: true, data: offline(), live: false };
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, { method: 'POST',
      headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    return { ok: true, data: (await res.json()) as T, live: true };
  } catch { return { ok: true, data: offline(), live: false }; }
}
const offlineNote = 'الخادم غير مربوط في هذه المعاينة — لا نتيجة محفوظة ولا مخترعة';
export const api = {
  marketBulletin: () => get<any>('/market/latest', () => ({
    bulletin: { bulletin_date: SNAPSHOT.marketDate, source: SNAPSHOT.marketSource },
    items: SNAPSHOT.marketItems.map(i => ({ item: i.item, min_piasters: i.min,
      common_piasters: i.common, max_piasters: i.max })), unit: 'قرش/كغ',
    staleWarning: `لقطة معاينة ${SNAPSHOT.marketDate} — تحقق من تاريخ النشرة` })),
  crops: () => get<any>('/crops', () => ({ crops: SNAPSHOT.crops })),
  directory: (category?: string) => get<any>(`/directory${category ? `?category=${category}` : ''}`,
    () => ({ entities: SNAPSHOT.directory.filter(e => !category || e.grp === category) })),
  programs: (crop: string, region: string) =>
    get<any>(`/programs?crop=${crop}&region=${region}`, () => ({ crop, region, approvals: [],
      missingData: ['الخادم غير مربوط في المعاينة — الاعتماد صفر والبرامج إرشادية غير معتمدة'] })),
  recommendation: (inputs: any) => post<any>('/programs/recommendation', inputs, () => ({
    recommendation: { label: 'إرشادي غير معتمد', nutrients: {}, warnings: [offlineNote],
      missingData: ['قيم الاحتياجات الموثقة غير منقولة بعد', 'الخادم غير مربوط في المعاينة'],
      confidence: 'منخفضة — معاينة بلا خادم' } })),
  diagnose: (b: any) => post<any>('/diagnoses', b, () => ({ status: 'vision_not_connected',
    category: 'unknown', categoryAr: 'غير معروف', confidence: null, confidenceLabel: null,
    visibleSigns: [], differential: [], needsMoreInfo: false, requestedInfo: [],
    variety: b?.variety || null, visionConnected: false,
    nextSteps: offlineNote + '؛ التحليل البصري غير مربوط بعد (لا خادم/مفتاح رؤية) — لا نتيجة مخترعة',
    pesticide: 'لا مادة مسماة — بوابة التسجيل الموثق، وملصق المنتج الأردني هو الحاكم' })),
  weather: async (region: string, coords?: { lat: number; lon: number }): Promise<ServiceResult<any>> => {
    try {
      const data = await fetchLiveWeather(coords
        ? { lat: coords.lat, lon: coords.lon, located: true } : { regionKey: region });
      return { ok: true, live: true, data };
    } catch (e: any) {
      return { ok: true, live: false, data: { region, days: [], alerts: [],
        error: e?.message || 'تعذر جلب الطقس الحي', source: 'تعذر جلب الطقس الحي الآن' } };
    }
  },
  pestControl: (crop: string, pest: string) =>
    get<any>(`/pest-control?crop=${crop}&pest=${pest}`, () => ({ recommendations: [],
      blocked: ['غير متحقق من التسجيل المحلي — لا مادة دون تسجيل أردني موثق وفترة أمان'] })),
  community: () => get<any>('/community', () => ({ posts: [], note: 'يُملأ بمحتوى حقيقي عند الإطلاق' })),
  ads: () => get<any>('/ads', () => ({ ads: [], note: 'إعلانات حرة؛ تُملأ عند الإطلاق' })),
  library: () => get<any>('/library', () => ({ items: [], note: 'المكتبة فارغة موسومة حتى محتوى موثق المصدر' })),
  notifications: () => get<any>('/notifications', () => ({ notifications: [] })),
  company: (id: number) => get<any>(`/directory/${id}`, () => {
    const e: any = SNAPSHOT.directory.find((x: any) => x.id === id);
    return { entity: e || null, products: [],
      productsNote: 'لا منتجات موثقة بعد — تُضاف من بروشورات الشركة وملصقاتها الحالية وأسعارها الموثقة المصدر، والمبيد بقيد تسجيل أردني موثق.',
      confirmation: e?.verified ? 'مؤكدة من المالك' : 'بيانات منشورة، غير مؤكدة مباشرة من المالك بعد',
      payment: 'لا دفع إلكتروني مربوط بعد: الشركة تؤكد التوفر والسعر والتوصيل والدفع بقنواتها (عند الاستلام/تحويل).' }; }),
  companyBenefits: () => get<any>('/companies/benefits', () => ({ benefits: COMPANY_BENEFITS, limits: COMPANY_LIMITS })),
  // طلب شراء/عرض سعر: بلا خادم لا يُحفظ ولا يُدّعى إرساله؛ يُجهَّز نصه فقط.
  order: (b: any) => post<any>('/orders', b, () => ({ status: 'not_saved_offline',
    note: offlineNote + ' — الطلب غير محفوظ وغير مرسل في المعاينة؛ اتصل بالشركة مباشرة أو أعد المحاولة عند ربط الخادم.',
    payment: 'لا دفع إلكتروني مربوط بعد: الشركة تؤكد التوفر والسعر والتوصيل والدفع بقنواتها (عند الاستلام/تحويل).' })),
  listingRequest: (b: any) => post<any>('/company-listing-requests', b, () => ({
    status: 'not_saved_offline',
    note: offlineNote + ' — طلب الإدراج غير محفوظ في المعاينة؛ يُحفظ بانتظار مراجعة المالك عند ربط الخادم.' })),
};
export const COMPANY_BENEFITS = [
  'صفحة شركة داخل «مستدام» تصل للمزارع وقت الحاجة: عند برنامج المحصول والتشخيص والمكافحة، لا إعلاناً عابراً.',
  'منتجات موثقة بالملصق الأردني الحالي ورقم التسجيل وفترة الأمان تبني ثقة المزارع وتقلل أسئلة ما قبل الشراء.',
  'طلبات شراء وعروض أسعار من داخل التطبيق تصل مجهزة إلى بريد الشركة أو واتساب مسؤولها، باسم العميل وهاتفه ومنطقته.',
  'تحديث الأسعار والتوفر عبر مسؤول تواصل واحد، فلا سعر قديم يحرج الشركة أمام العميل.',
  'إدراج أساسي مجاني بمرحلة الإطلاق مقابل بيانات موثقة (بروشور وملصق وجهين وأسعار) — لا رسوم إدراج الآن.'];
export const COMPANY_LIMITS = [
  'لا دفع إلكتروني مربوط بعد: الشركة تؤكد التوفر والسعر والتوصيل والدفع بقنواتها (عند الاستلام/تحويل).',
  'لا منتج مبيد يُعرض للشراء كتوصية قبل قيد تسجيل أردني موثق من ملصق حالي.',
  'الإدراج والمنتجات بمراجعة المهندس المالك وتوقيعه، لا نشر تلقائي.'];
export const SNAPSHOT_NOTE = SNAPSHOT.note;
