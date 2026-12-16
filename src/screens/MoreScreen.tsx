import React, { useEffect, useState } from 'react';
import { Card, Screen } from './common';
import { api } from '../services/api';
export default function MoreScreen() {
  const [ents, setEnts] = useState<any[]>([]);
  useEffect(() => { api.directory().then(r => r.ok && setEnts(r.data.entities)); }, []);
  const n = (g: string) => ents.filter(e => e.grp === g).length;
  const sample = ents.slice(0, 8).map(e => `${e.name} — ${e.city}`).join('\n');
  return (
    <Screen title="المزيد">
      <Card title="كل الأقسام" body="المكافحة، الدليل (شركات/مانحة/حكومية)، الطقس، بستاني، شبكات الري، الحاسبات، اسأل مهندس، السوق المركزي، المجتمع، الإعلانات، المكتبة، الإشعارات، وضع المالك." />
      <Card title={`الدليل (${ents.length} جهة)`}
        body={ents.length ? `شركات ${n('company')}، حكومية ${n('government')}، مانحة ${n('donor')} — غير مؤكدة مباشرة من المالك بعد.\n${sample}` : 'جارٍ الجلب…'} />
      <Card title="المكافحة" body="بوابة التسجيل مغلقة: لا مادة تُعرض كتوصية مؤكدة دون تسجيل أردني موثق وفترة أمان، حتى تصل ملصقات الشركات." />
    </Screen>
  );
}
