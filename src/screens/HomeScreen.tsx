import React from 'react';
import { Card, Screen } from './common';
export default function HomeScreen() {
  return (
    <Screen title="الرئيسية">
      <Card title="مستدام — الأردن فقط" body="زراعة أردنية بعلم وتوقيع مهندس. البرامج والتشخيص والمكافحة والدليل والطقس والسوق في مكان واحد." />
      <Card title="تنبيهات اليوم" body="صقيع وحر ورياح وتغيّر أسعار السوق تظهر هنا بعد ربط الخادم — لا تنبيهات وهمية قبل ذلك." />
    </Screen>
  );
}
