import React, { useEffect, useState } from 'react';
import { Card, Screen } from './common';
import { api } from '../services/api';
const tierAr: Record<string, string> = { candidate: 'مرشح اعتماد أول', priority: 'أولوية', developing: 'قيد التطوير' };
export default function ProgramsScreen() {
  const [crops, setCrops] = useState<any[]>([]);
  useEffect(() => { api.crops().then(r => r.ok && setCrops(r.data.crops)); }, []);
  const top = crops.filter(c => c.tier !== 'developing')
    .map(c => `${c.nameAr} — ${tierAr[c.tier]}`).join('\n');
  return (
    <Screen title="البرامج">
      <Card title="الاعتماد" body="لا برنامج «معتمد» دون توقيع المهندس المالك؛ الاعتماد الآن صفر، وزيتون المفرق أول مرشح قيد المراجعة. غير الموقّع يظهر «إرشادي غير معتمد» بنطاق مشروط. الإكثار داخل برنامج كل محصول." />
      <Card title={`المحاصيل (${crops.length || 51}) — الأولويات`}
        body={top || 'جارٍ الجلب…'} />
      <Card title="الفلترة" body="المنطقة الأردنية (17)، نوع الزراعة، بعل/مروي، عضوي/تقليدي، محمي/مكشوف. الوحدات لتر/كغ/دونم والبيت البلاستيكي 45×9م." />
    </Screen>
  );
}
