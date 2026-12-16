// ثلاث لغات كما في «مستدام» الحالي: عربي (RTL افتراضي)، إنجليزي، فرنسي.
export type Lang = 'ar' | 'en' | 'fr';
export const isRTL = (l: Lang) => l === 'ar';
export const strings = {
  ar: { appName: 'مستدام', home: 'الرئيسية', programs: 'البرامج', diagnosis: 'التشخيص', more: 'المزيد',
        tagline: 'زراعة أردنية بعلم وتوقيع مهندس', jordanOnly: 'الأردن فقط' },
  en: { appName: 'Mustadam', home: 'Home', programs: 'Programs', diagnosis: 'Diagnosis', more: 'More',
        tagline: 'Jordanian agriculture, engineer-signed', jordanOnly: 'Jordan only' },
  fr: { appName: 'Mustadam', home: 'Accueil', programs: 'Programmes', diagnosis: 'Diagnostic', more: 'Plus',
        tagline: 'Agriculture jordanienne signée par un ingénieur', jordanOnly: 'Jordanie uniquement' },
} as const;
