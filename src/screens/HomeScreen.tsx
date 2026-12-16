import React, { useEffect, useState } from 'react';
import { Card, Screen } from './common';
import { api, SNAPSHOT_NOTE } from '../services/api';
export default function HomeScreen() {
  const [market, setMarket] = useState<any>(null); const [weather, setWeather] = useState<any>(null);
  useEffect(() => { api.marketBulletin().then(r => r.ok && setMarket(r.data));
    api.weather('mafraq').then(r => r.ok && setWeather(r.data)); }, []);
  const lines = market?.items?.slice(0, 6)
    .map((i: any) => `${i.item}: ${i.min_piasters}–${i.max_piasters} قرش/كغ`).join('\n');
  return (
    <Screen title="الرئيسية">
      <Card title="مستدام — الأردن فقط" body="زراعة أردنية بعلم وتوقيع مهندس. البرامج والتشخيص والمكافحة والدليل والطقس والسوق في مكان واحد." />
      <Card title={`السوق المركزي — نشرة ${market?.bulletin?.bulletin_date ?? '…'}`}
        body={lines ? `${lines}\n${market.bulletin.source}` : 'جارٍ الجلب…'} />
      <Card title="طقس المفرق وتنبيهات اليوم" body={weather?.days?.length
        ? weather.days.slice(0, 3).map((d: any) => `${d.date}: ${d.tempMinC}–${d.tempMaxC}°م، ET0 ${d.et0Mm ?? '—'}مم`).join('\n') +
          (weather.alerts?.length ? '\n' + weather.alerts.map((a: any) => a.title + ': ' + a.body).join('\n') : '\nلا تنبيهات صقيع/حر/رياح في التوقع')
        : (weather?.source || 'جارٍ جلب الطقس الحي…')} />
      <Card title="معاينة" body={SNAPSHOT_NOTE} />
    </Screen>
  );
}
