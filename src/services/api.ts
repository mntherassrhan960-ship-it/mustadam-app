// طبقة خدمات «مستدام»: تتصل بالخادم عند ضبط EXPO_PUBLIC_API_BASE_URL،
// وإلا ترجع لقطة معاينة موسومة التاريخ بصراحة — لا بيانات وهمية أبداً.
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
export const api = {
  marketBulletin: () => get<any>('/market/latest', () => ({
    bulletin: { bulletin_date: SNAPSHOT.marketDate, source: SNAPSHOT.marketSource },
    items: SNAPSHOT.marketItems.map(i => ({ item: i.item, min_piasters: i.min,
      common_piasters: i.common, max_piasters: i.max })), unit: 'قرش/كغ' })),
  crops: () => get<any>('/crops', () => ({ crops: SNAPSHOT.crops })),
  directory: (category?: string) => get<any>(`/directory${category ? `?category=${category}` : ''}`,
    () => ({ entities: SNAPSHOT.directory.filter(e => !category || e.grp === category) })),
  programs: (crop: string, region: string) =>
    get<any>(`/programs?crop=${crop}&region=${region}`, () => ({ crop, region, approvals: [],
      missingData: ['الخادم غير مربوط في المعاينة — الاعتماد صفر والبرامج إرشادية غير معتمدة'] })),
  notifications: () => get<any>('/notifications', () => ({ notifications: [] })),
};
export const SNAPSHOT_NOTE = SNAPSHOT.note;
