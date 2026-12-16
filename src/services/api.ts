// طبقة خدمات منفصلة جاهزة للربط بالخادم. لا خادم بعد: كل دالة ترجع حالة صريحة
// «غير مربوط» بدل بيانات وهمية، حتى يُبنى خادم «مستدام» ويُضبط EXPO_PUBLIC_API_BASE_URL.
export const API_BASE_URL: string | null = process.env.EXPO_PUBLIC_API_BASE_URL || null;
export type ServiceResult<T> = { ok: true; data: T } | { ok: false; reason: 'not_connected' | 'error'; message: string };
const notConnected = <T>(): ServiceResult<T> => ({
  ok: false, reason: 'not_connected',
  message: 'الخادم غير مربوط بعد — هذه الخدمة تُفعَّل بعد بناء خادم مستدام.',
});
async function get<T>(path: string): Promise<ServiceResult<T>> {
  if (!API_BASE_URL) return notConnected<T>();
  try {
    const res = await fetch(`${API_BASE_URL}${path}`);
    if (!res.ok) return { ok: false, reason: 'error', message: `HTTP ${res.status}` };
    return { ok: true, data: (await res.json()) as T };
  } catch (e) { return { ok: false, reason: 'error', message: String(e) }; }
}
export const api = {
  weather: (region: string) => get(`/weather?region=${encodeURIComponent(region)}`),
  marketBulletin: () => get('/market/latest'),
  directory: (category: 'companies' | 'donors' | 'government') => get(`/directory?category=${category}`),
  programs: (crop: string, region: string) => get(`/programs?crop=${crop}&region=${region}`),
  diagnosisHistory: () => get('/diagnoses'),
  notifications: () => get('/notifications'),
};
