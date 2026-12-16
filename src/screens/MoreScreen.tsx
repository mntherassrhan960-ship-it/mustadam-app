import React, { useState } from 'react';
import { Btn, Card, Screen } from './common';
import SectionScreen, { SECTIONS } from './SectionsScreen';
export default function MoreScreen() {
  const [section, setSection] = useState<string | null>(null);
  if (section) return <SectionScreen id={section} back={() => setSection(null)} />;
  return (
    <Screen title="المزيد ⋯">
      <Card title="كل الأقسام" body="المكافحة والدليل والمانحة والسوق والطقس وبستاني وشبكات الري والحاسبات واسأل مهندس والمجتمع والإعلانات والمكتبة والإشعارات." />
      {SECTIONS.map(([id, label]) => <Btn key={id} label={label} onPress={() => setSection(id)} />)}
    </Screen>
  );
}
