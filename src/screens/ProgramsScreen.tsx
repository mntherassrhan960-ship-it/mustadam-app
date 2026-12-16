import React from 'react';
import { Card, Screen } from './common';
export default function ProgramsScreen() {
  return (
    <Screen title="البرامج">
      <Card title="برامج المحاصيل" body="فلترة متسلسلة: المنطقة الأردنية، نوع الزراعة، بعل/مروي، عضوي/تقليدي، محمي/مكشوف. الإكثار داخل برنامج كل محصول." />
      <Card title="الاعتماد" body="لا برنامج «معتمد» دون توقيع المهندس المالك؛ غير الموقّع يظهر «إرشادي غير معتمد» بنطاق مشروط." />
    </Screen>
  );
}
