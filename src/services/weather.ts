// طقس حي تلقائي حسب موقع المستخدم أو منطقته الأردنية — Open-Meteo مباشرة
// من الجهاز (لا يحتاج خادماً)، مع ET0 مرجعي FAO فعلي لا لقطة فارغة.
import { Platform } from 'react-native';

export interface Region { key: string; nameAr: string; lat: number; lon: number }
export const REGIONS17: Region[] = [
  { key: 'amman', nameAr: 'عمّان', lat: 31.95, lon: 35.93 },
  { key: 'irbid', nameAr: 'إربد', lat: 32.56, lon: 35.85 },
  { key: 'zarqa', nameAr: 'الزرقاء', lat: 32.07, lon: 36.09 },
  { key: 'mafraq', nameAr: 'المفرق', lat: 32.34, lon: 36.21 },
  { key: 'balqa', nameAr: 'البلقاء (السلط)', lat: 32.04, lon: 35.73 },
  { key: 'madaba', nameAr: 'مادبا', lat: 31.72, lon: 35.79 },
  { key: 'karak', nameAr: 'الكرك', lat: 31.18, lon: 35.70 },
  { key: 'tafilah', nameAr: 'الطفيلة', lat: 30.84, lon: 35.60 },
  { key: 'maan', nameAr: 'معان', lat: 30.19, lon: 35.73 },
  { key: 'aqaba', nameAr: 'العقبة', lat: 29.53, lon: 35.01 },
  { key: 'jerash', nameAr: 'جرش', lat: 32.27, lon: 35.90 },
  { key: 'ajloun', nameAr: 'عجلون', lat: 32.33, lon: 35.75 },
  { key: 'ghor', nameAr: 'الأغوار الوسطى', lat: 32.19, lon: 35.62 },
  { key: 'north_ghor', nameAr: 'الأغوار الشمالية', lat: 32.61, lon: 35.61 },
  { key: 'south_ghor', nameAr: 'الأغوار الجنوبية', lat: 31.10, lon: 35.57 },
  { key: 'azraq', nameAr: 'الأزرق', lat: 31.83, lon: 36.82 },
  { key: 'wadi_araba', nameAr: 'وادي عربة', lat: 30.62, lon: 35.30 },
];
export const regionByKey = (k: string) => REGIONS17.find(r => r.key === k) || REGIONS17[3];
export function nearestRegion(lat: number, lon: number): Region {
  let best = REGIONS17[0], bd = Infinity;
  for (const r of REGIONS17) {
    const d = (r.lat - lat) ** 2 + (r.lon - lon) ** 2;
    if (d < bd) { bd = d; best = r; }
  }
  return best;
}
// موقع الجهاز: متصفح الويب مباشرة، وعلى الهاتف يطلب الإذن عبر واجهة المتصفح/النظام
// المتاحة؛ إن رُفض أو تعذر يرجع خطأ صريحاً ويبقى اختيار المنطقة يدوياً.
export function detectLocation(): Promise<{ lat: number; lon: number }> {
  return new Promise((resolve, reject) => {
    const geo: any = (globalThis as any).navigator?.geolocation;
    if (!geo) return reject(new Error(Platform.OS === 'web'
      ? 'المتصفح لا يدعم تحديد الموقع' : 'تحديد الموقع يحتاج إذن الجهاز — اختر منطقتك يدوياً'));
    geo.getCurrentPosition(
      (p: any) => resolve({ lat: p.coords.latitude, lon: p.coords.longitude }),
      (e: any) => reject(new Error(e?.code === 1 ? 'رفضت إذن الموقع — اختر منطقتك يدوياً'
        : 'تعذر تحديد الموقع الآن — اختر منطقتك يدوياً')),
      { timeout: 10000, maximumAge: 600000 });
  });
}
export interface WeatherDay { date: string; tempMaxC: number; tempMinC: number;
  rainMm: number; rainProb: number | null; windMaxKmh: number; et0Mm: number | null }
export interface LiveWeather { regionKey: string; regionName: string; lat: number; lon: number;
  located: boolean; current: { tempC: number; humidityPct: number; windKmh: number; time: string } | null;
  days: WeatherDay[]; alerts: { title: string; body: string }[];
  source: string; fetchedAt: string }
export async function fetchLiveWeather(opts: { regionKey?: string; lat?: number; lon?: number;
  located?: boolean }): Promise<LiveWeather> {
  const region = opts.lat != null && opts.lon != null
    ? nearestRegion(opts.lat, opts.lon) : regionByKey(opts.regionKey || 'mafraq');
  const lat = opts.lat ?? region.lat, lon = opts.lon ?? region.lon;
  const u = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    '&current=temperature_2m,relative_humidity_2m,wind_speed_10m' +
    '&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,et0_fao_evapotranspiration' +
    '&timezone=Asia%2FAmman&forecast_days=7';
  const res = await fetch(u);
  if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}`);
  const d = await res.json(); const dy = d.daily;
  if (!dy?.time?.length) throw new Error('رد الطقس فارغ من المصدر');
  const days: WeatherDay[] = dy.time.map((date: string, i: number) => ({
    date, tempMaxC: Math.round(dy.temperature_2m_max[i]), tempMinC: Math.round(dy.temperature_2m_min[i]),
    rainMm: dy.precipitation_sum[i] ?? 0, rainProb: dy.precipitation_probability_max?.[i] ?? null,
    windMaxKmh: Math.round(dy.wind_speed_10m_max[i]),
    et0Mm: dy.et0_fao_evapotranspiration?.[i] != null ? +dy.et0_fao_evapotranspiration[i].toFixed(2) : null }));
  const alerts = days.flatMap(x => [
    ...(x.tempMinC <= 2 ? [{ title: 'تنبيه صقيع محتمل', body: `${x.date}: دنيا ${x.tempMinC}°م — احمِ الشتلات والبيوت البلاستيكية.` }] : []),
    ...(x.tempMaxC >= 38 ? [{ title: 'موجة حر', body: `${x.date}: عظمى ${x.tempMaxC}°م — ريّ مبكر وتظليل عند الحاجة.` }] : []),
    ...(x.windMaxKmh >= 45 ? [{ title: 'رياح قوية', body: `${x.date}: رياح حتى ${x.windMaxKmh} كم/س — ثبّت الأغطية والدعامات وأجّل الرش.` }] : []),
  ]);
  return { regionKey: region.key, regionName: region.nameAr, lat, lon, located: !!opts.located,
    current: d.current ? { tempC: Math.round(d.current.temperature_2m * 10) / 10,
      humidityPct: Math.round(d.current.relative_humidity_2m),
      windKmh: Math.round(d.current.wind_speed_10m), time: d.current.time } : null,
    days, alerts, fetchedAt: new Date().toISOString(),
    source: `طقس حي Open-Meteo ${opts.located ? 'لموقعك' : 'لمنطقة ' + region.nameAr} — توقع نموذج لا قياس محطة` };
}
