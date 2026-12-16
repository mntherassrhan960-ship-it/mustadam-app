// طبقة خدمات «مستدام»: خادم عند ضبط EXPO_PUBLIC_API_BASE_URL، وإلا لقطة
// معاينة موسومة التاريخ — لا بيانات وهمية، وما يحتاج خادماً يُوسم صراحة.
import { SNAPSHOT } from './snapshot';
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
    category: 'unknown', confidence: null, nextSteps: offlineNote + '؛ التحليل البصري غير مربوط بعد',
    pesticide: 'لا مادة مسماة — بوابة التسجيل الموثق' })),
  weather: async (region: string): Promise<ServiceResult<any>> => {
    if (API_BASE_URL) return get<any>(`/weather?region=${region}`, () => ({ region, days: [], alerts: [], source: 'تعذر جلب الطقس' }));
    const coords: Record<string, [number, number]> = { mafraq: [32.34, 36.21], amman: [31.95, 35.93],
      irbid: [32.55, 35.85], ghor: [31.95, 35.58], north_ghor: [32.45, 35.62], karak: [31.18, 35.70],
      aqaba: [29.53, 35.01], azraq: [31.83, 36.82] };
    const [lat, lon] = coords[region] || coords.mafraq;
    try {
      const u = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,et0_fao_evapotranspiration&timezone=Asia%2FAmman&forecast_days=7`;
      const d = await (await fetch(u)).json(); const dy = d.daily;
      const days = dy.time.map((date: string, i: number) => ({ date, tempMaxC: Math.round(dy.temperature_2m_max[i]),
        tempMinC: Math.round(dy.temperature_2m_min[i]), rainMm: dy.precipitation_sum[i] ?? 0,
        rainProb: dy.precipitation_probability_max?.[i] ?? null, windMaxKmh: Math.round(dy.wind_speed_10m_max[i]),
        et0Mm: dy.et0_fao_evapotranspiration?.[i] != null ? +dy.et0_fao_evapotranspiration[i].toFixed(2) : null }));
      const alerts = days.flatMap((x: any) => [
        ...(x.tempMinC <= 2 ? [{ title: 'تنبيه صقيع محتمل', body: `${x.date}: حرارة دنيا ${x.tempMinC}°م — احمِ الشتلات والبيوت البلاستيكية.` }] : []),
        ...(x.tempMaxC >= 38 ? [{ title: 'موجة حر', body: `${x.date}: حرارة عظمى ${x.tempMaxC}°م — ريّ مبكر وتظليل عند الحاجة.` }] : []),
        ...(x.windMaxKmh >= 45 ? [{ title: 'رياح قوية', body: `${x.date}: رياح حتى ${x.windMaxKmh} كم/س — ثبّت الأغطية والدعامات.` }] : []),
      ]);
      return { ok: true, live: true, data: { region, days, alerts, source: 'طقس حي Open-Meteo — توقع لا قياس محطة' } };
    } catch { return { ok: true, live: false, data: { region, days: [], alerts: [], source: 'تعذر جلب الطقس الحي الآن' } }; }
  },
  pestControl: (crop: string, pest: string) =>
    get<any>(`/pest-control?crop=${crop}&pest=${pest}`, () => ({ recommendations: [],
      blocked: ['غير متحقق من التسجيل المحلي — لا مادة دون تسجيل أردني موثق وفترة أمان'] })),
  community: () => get<any>('/community', () => ({ posts: [], note: 'يُملأ بمحتوى حقيقي عند الإطلاق' })),
  ads: () => get<any>('/ads', () => ({ ads: [], note: 'إعلانات حرة؛ تُملأ عند الإطلاق' })),
  library: () => get<any>('/library', () => ({ items: [], note: 'المكتبة فارغة موسومة حتى محتوى موثق المصدر' })),
  notifications: () => get<any>('/notifications', () => ({ notifications: [] })),
};
export const SNAPSHOT_NOTE = SNAPSHOT.note;
