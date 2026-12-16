import React, { useEffect, useState } from 'react';
import { Card, Screen } from './common';
import { api, SNAPSHOT_NOTE } from '../services/api';
export default function HomeScreen() {
  const [market, setMarket] = useState<any>(null);
  useEffect(() => { api.marketBulletin().then(r => r.ok && setMarket(r.data)); }, []);
  const lines = market?.items?.slice(0, 6)
    .map((i: any) => `${i.item}: ${i.min_piasters}–${i.max_piasters} قرش/كغ`).join('\n');
  return (
    <Screen title="الرئيسية">
      <Card title="مستدام — الأردن فقط" body="زراعة أردنية بعلم وتوقيع مهندس. البرامج والتشخيص والمكافحة والدليل والطقس والسوق في مكان واحد." />
      <Card title={`السوق المركزي — نشرة ${market?.bulletin?.bulletin_date ?? '…'}`}
        body={lines ? `${lines}\n${market.bulletin.source}` : 'جارٍ الجلب…'} />
      <Card title="تنبيهات اليوم" body="صقيع وحر ورياح وتغيّر أسعار السوق تظهر هنا من الخادم — لا تنبيهات وهمية." />
      <Card title="معاينة" body={SNAPSHOT_NOTE} />
    </Screen>
  );
}
