// طقس حي للمناطق الأردنية الـ17 — Open-Meteo أساسي، MET Norway بديل.
// الإحداثيات نقاط تمثيلية لعواصم/مواقع المناطق، تُوسم كمصدر لا كقياس محطة.
export const REGION_COORDS = {
  amman: [31.95, 35.93], irbid: [32.56, 35.85], zarqa: [32.07, 36.09],
  mafraq: [32.34, 36.21], balqa: [32.04, 35.73], madaba: [31.72, 35.79],
  karak: [31.18, 35.70], tafilah: [30.84, 35.60], maan: [30.19, 35.73],
  aqaba: [29.53, 35.01], jerash: [32.27, 35.90], ajloun: [32.33, 35.75],
  ghor: [32.19, 35.62], north_ghor: [32.61, 35.61], south_ghor: [31.10, 35.57],
  azraq: [31.83, 36.82], wadi_araba: [30.62, 35.30],
};
export function weatherAlerts(days) {
  const out = [];
  for (const d of days) {
    if (d.tempMinC != null && d.tempMinC <= 2)
      out.push({ kind: 'frost', date: d.date, title: 'تنبيه صقيع',
        body: `حرارة دنيا متوقعة ${d.tempMinC}°م بتاريخ ${d.date} — احمِ الشتلات والري الليلي حسب إرشاد مهندسك` });
    if (d.tempMaxC != null && d.tempMaxC >= 40)
      out.push({ kind: 'heat', date: d.date, title: 'موجة حر',
        body: `حرارة عظمى متوقعة ${d.tempMaxC}°م بتاريخ ${d.date} — قدّم الري لصباحاً وراقب الإجهاد` });
    if (d.windMaxKmh != null && d.windMaxKmh >= 50)
      out.push({ kind: 'wind', date: d.date, title: 'رياح قوية',
        body: `سرعة رياح قصوى متوقعة ${d.windMaxKmh} كم/س بتاريخ ${d.date} — أجّل الرش وثبّت الأغطية` });
  }
  return out;
}
async function openMeteo([lat, lon]) {
  const u = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    '&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max,et0_fao_evapotranspiration' +
    '&timezone=Asia%2FAmman&forecast_days=7';
  const r = await fetch(u); if (!r.ok) throw new Error(`Open-Meteo HTTP ${r.status}`);
  const j = await r.json(), d = j.daily;
  return d.time.map((date, i) => ({ date, tempMaxC: d.temperature_2m_max[i],
    tempMinC: d.temperature_2m_min[i], rainMm: d.precipitation_sum[i],
    windMaxKmh: d.wind_speed_10m_max[i], et0Mm: d.et0_fao_evapotranspiration[i] }));
}
async function metNorway([lat, lon]) {
  const r = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat}&lon=${lon}`,
    { headers: { 'user-agent': 'MustadamApp/0.2 (Jordan agriculture)' } });
  if (!r.ok) throw new Error(`MET Norway HTTP ${r.status}`);
  const j = await r.json(), byDay = {};
  for (const t of j.properties.timeseries) {
    const date = t.time.slice(0, 10), v = t.data.instant.details;
    const day = byDay[date] ||= { date, tempMaxC: -99, tempMinC: 99, rainMm: 0, windMaxKmh: 0, et0Mm: null };
    day.tempMaxC = Math.max(day.tempMaxC, v.air_temperature);
    day.tempMinC = Math.min(day.tempMinC, v.air_temperature);
    day.windMaxKmh = Math.max(day.windMaxKmh, Math.round(v.wind_speed * 3.6));
    day.rainMm += t.data.next_1_hours?.details?.precipitation_amount || 0;
  }
  return Object.values(byDay).slice(0, 7).map((d) => ({ ...d, rainMm: Math.round(d.rainMm * 10) / 10 }));
}
export async function fetchWeather(regionKey) {
  const coords = REGION_COORDS[regionKey];
  if (!coords) return null;
  let days, source;
  try { days = await openMeteo(coords); source = 'Open-Meteo (نموذج، نقطة تمثيلية للمنطقة)'; }
  catch { days = await metNorway(coords); source = 'MET Norway بديل (ET0 غير متاح منه)'; }
  return { region: regionKey, source, fetchedAt: new Date().toISOString(),
    days, alerts: weatherAlerts(days),
    et0Note: 'ET0 مرجعي FAO من النموذج؛ ETc = ET0 × Kc حسب المحصول والمرحلة' };
}
