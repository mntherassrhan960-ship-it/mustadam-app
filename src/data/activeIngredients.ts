// مواد فعالة مرجعية ضد الآفات — بلا أسماء تجارية وبلا جرعة.
// اختيار منتج مسجل أردنياً وجرعته وفترة أمانه من ملصقه فقط؛ هذا لا يفتح
// بوابة التوصية المؤكدة. PHI يختلف بالمنتج والتركيز والمحصول وبلد التسجيل.
export interface ActiveIngredient {
  nameAr: string; nameEn: string; group: string; moa: string;
  targets: string; warnings: string; phi: string;
}
export const AI_DISCLAIMER = 'مادة فعالة مرجعية — اختيار منتج مسجل أردنياً وجرعته وفترة أمانه من ملصقه فقط. فترة الأمان PHI تختلف باختلاف المنتج والتركيز والمحصول وبلد التسجيل، وملصق المنتج المسجل أردنياً هو الحاكم النهائي قبل القطف.';
const PHI_UNKNOWN = 'غير موثقة بعد لهذا المحصول — من ملصق المنتج الأردني فقط';
export const ACTIVE_INGREDIENTS: Record<string, ActiveIngredient[]> = {
  olive: [
    { nameAr: 'سبينوساد', nameEn: 'Spinosad', group: 'IRAC 5', moa: 'منشّط مستقبلات نيكوتينية (سبينوسين)', targets: 'ذبابة ثمار الزيتون وعثة الزيتون (طعوم/رش جزئي مرجعياً)', warnings: 'سام للنحل وهو رطب — لا رش وقت الإزهار ونشاط النحل؛ دوّر مع مجموعة أخرى غير 5', phi: 'بندورة: 1 يوم (UC IPM، أمريكا) و3 أيام بملصقات أخرى — للزيتون ' + PHI_UNKNOWN },
    { nameAr: 'هيدروكسيد النحاس', nameEn: 'Copper hydroxide', group: 'FRAC M01', moa: 'مبيد فطري/بكتيري تلامسي متعدد المواقع', targets: 'سل الزيتون وعين الطاووس وقائياً', warnings: 'تراكم نحاس بالتربة مع التكرار، سمية مائية، لا خلط مع زيوت/كبريت دون ملصق، حذر سمية نباتية بمحلول حامضي', phi: 'زيتون: 0 يوم بملصق أمريكي (EPA) مقابل 21 يوماً بملصق يوناني/أوروبي — الفرق نفسه يثبت أن الملصق الأردني هو الحاكم' },
    { nameAr: 'بكتيريا باسيلس ثورينجينسس', nameEn: 'Bacillus thuringiensis (Bt)', group: 'IRAC 11A', moa: 'سموم بلورية معوية ليرقات حرشفية الأجنحة', targets: 'يرقات عثة الزيتون', warnings: 'آمن نسبياً للنحل والأعداء، يتحلل بالشمس فيحتاج توقيت يرقات صغيرة', phi: '0 يوم بمراجع UC IPM/PNW (أمريكا) لعدة محاصيل — للزيتون ' + PHI_UNKNOWN },
  ],
  tomato: [
    { nameAr: 'سبينوساد / سبينيتورام', nameEn: 'Spinosad / Spinetoram', group: 'IRAC 5', moa: 'سبينوسينات — مستقبلات نيكوتينية', targets: 'توتا أبسلوتا والتربس والديدان', warnings: 'سام للنحل رطباً، دوّر خارج مجموعة 5، حد أقصى موسمي بالملصق', phi: 'بندورة: 1 يوم (UC IPM، أمريكا)؛ 3 أيام بملصقات بلدان أخرى' },
    { nameAr: 'كلورانترانيليبرول', nameEn: 'Chlorantraniliprole', group: 'IRAC 28', moa: 'دياميد — مستقبلات ريانودين عضلية', targets: 'توتا والديدان القارضة/الثمار', warnings: 'أقل سمية للنحل من كثير غيره لكن لا رش إزهار، دوّر مع 5 أو 11A', phi: 'بندورة: 1 يوم (UC IPM، أمريكا)' },
    { nameAr: 'أزاديراكتين (نيم)', nameEn: 'Azadirachtin', group: 'IRAC UN', moa: 'منظم نمو ومضاد تغذية نباتي', targets: 'ذبابة بيضاء ومن ويرقات صغيرة', warnings: 'حرق ورقي بحر شديد، سمية أسماك، رش مساءً', phi: '0 يوم (UC IPM/PNW، أمريكا)' },
    { nameAr: 'مانكوزيب / كلوروثالونيل', nameEn: 'Mancozeb / Chlorothalonil', group: 'FRAC M03 / M05', moa: 'فطري تلامسي متعدد المواقع وقائي', targets: 'ندوة مبكرة/متأخرة وقائياً', warnings: 'لا يعالج إصابة قائمة، حذر مائي وجلدي، دوّر مع فطري جهازي بمجموعة مختلفة عند الحاجة', phi: PHI_UNKNOWN },
  ],
  cucumber: [
    { nameAr: 'كبريت', nameEn: 'Sulfur', group: 'FRAC M02', moa: 'فطري/عناكبي تلامسي', targets: 'بياض دقيقي وعناكب', warnings: 'حرق بحرارة عالية وبالقرعيات حساسية — ملصق فقط، لا خلط مع زيوت', phi: PHI_UNKNOWN },
    { nameAr: 'أزاديراكتين / صابون بوتاسي', nameEn: 'Azadirachtin / Potassium soap', group: 'IRAC UN / UNE', moa: 'منظم نمو / تلامسي مخنق', targets: 'من وذبابة بيضاء وعناكب', warnings: 'تغطية كاملة لأسفل الورقة، حذر حرق بحر', phi: 'أزاديراكتين 0 يوم (UC IPM، أمريكا)' },
    { nameAr: 'أبامكتين', nameEn: 'Abamectin', group: 'IRAC 6', moa: 'أفرمكتين — قنوات كلوريد', targets: 'عناكب وصانعات أنفاق وتربس', warnings: 'سام جداً للنحل والأسماك، دوّر خارج 6', phi: PHI_UNKNOWN },
  ],
  potato: [
    { nameAr: 'مانكوزيب', nameEn: 'Mancozeb', group: 'FRAC M03', moa: 'فطري تلامسي وقائي متعدد المواقع', targets: 'ندوة متأخرة/مبكرة وقائياً', warnings: 'وقائي فقط، حذر مائي، دوّر مع FRAC جهازي مختلف', phi: PHI_UNKNOWN },
    { nameAr: 'سبينوساد', nameEn: 'Spinosad', group: 'IRAC 5', moa: 'سبينوسين', targets: 'خنفساء كولورادو وديدان', warnings: 'نحل رطباً، تدوير مقاومة', phi: 'بطاطا: ' + PHI_UNKNOWN },
    { nameAr: 'هيدروكسيد النحاس', nameEn: 'Copper hydroxide', group: 'FRAC M01', moa: 'تلامسي متعدد المواقع', targets: 'ندوة وبكتيريا وقائياً', warnings: 'تراكم تربة وسمية مائية', phi: 'بطاطا: 21 يوماً بملصق يوناني/أوروبي مقابل 0 بملصق أمريكي عام — الأردني حاكم' },
  ],
  onion: [
    { nameAr: 'سبينوساد / سبينيتورام', nameEn: 'Spinosad / Spinetoram', group: 'IRAC 5', moa: 'سبينوسينات', targets: 'تربس البصل', warnings: 'نحل رطباً، تدوير خارج 5', phi: 'بصل: ' + PHI_UNKNOWN },
    { nameAr: 'مانكوزيب / هيدروكسيد النحاس', nameEn: 'Mancozeb / Copper hydroxide', group: 'FRAC M03 / M01', moa: 'فطري تلامسي وقائي', targets: 'بياض زغبي ولفحة أرجوانية وقائياً', warnings: 'وقائي، حذر مائي وتراكم نحاس', phi: PHI_UNKNOWN },
  ],
  pepper: [
    { nameAr: 'سبينوساد', nameEn: 'Spinosad', group: 'IRAC 5', moa: 'سبينوسين', targets: 'تربس وديدان', warnings: 'نحل رطباً', phi: 'فلفل: 1 يوم (Mississippi State Extension، أمريكا)' },
    { nameAr: 'أزاديراكتين', nameEn: 'Azadirachtin', group: 'IRAC UN', moa: 'منظم نمو نباتي', targets: 'من وذبابة بيضاء', warnings: 'حرق بحر، سمية أسماك', phi: '0 يوم (UC IPM، أمريكا)' },
  ],
  citrus: [
    { nameAr: 'سبينوساد (طعوم)', nameEn: 'Spinosad bait', group: 'IRAC 5', moa: 'سبينوسين بطعم جاذب', targets: 'ذبابة فاكهة البحر المتوسط', warnings: 'طعوم جزئية تقلل تعرض النحل، لا رش إزهار', phi: 'حمضيات: ' + PHI_UNKNOWN },
    { nameAr: 'زيت معدني/نباتي', nameEn: 'Horticultural oil', group: 'IRAC UNE', moa: 'خنق تلامسي', targets: 'قشريات ومن وعناكب', warnings: 'حرق بحر وجفاف، لا خلط مع كبريت/نحاس دون ملصق', phi: '0 يوم بمراجع أمريكية عامة — حمضيات أردنياً ' + PHI_UNKNOWN },
    { nameAr: 'هيدروكسيد النحاس', nameEn: 'Copper hydroxide', group: 'FRAC M01', moa: 'تلامسي متعدد المواقع', targets: 'تقرح بكتيري وعفن وقائياً', warnings: 'تراكم تربة، سمية مائية', phi: 'حمضيات: 21 يوماً بملصق يوناني/أوروبي مقابل 0 أمريكي — الأردني حاكم' },
  ],
  grapes: [
    { nameAr: 'كبريت', nameEn: 'Sulfur', group: 'FRAC M02', moa: 'تلامسي', targets: 'بياض دقيقي وعناكب', warnings: 'حرق بحر، لا خلط زيوت', phi: PHI_UNKNOWN },
    { nameAr: 'هيدروكسيد النحاس', nameEn: 'Copper hydroxide', group: 'FRAC M01', moa: 'تلامسي وقائي', targets: 'بياض زغبي وقائياً', warnings: 'تراكم تربة ومائي', phi: 'عنب نبيذ: 21 يوماً بملصق يوناني/أوروبي — عنب مائدة أردنياً ' + PHI_UNKNOWN },
    { nameAr: 'Bt / سبينوساد', nameEn: 'Bt / Spinosad', group: 'IRAC 11A / 5', moa: 'معوي يرقات / سبينوسين', targets: 'دودة عناقيد العنب', warnings: 'توقيت يرقات صغيرة، نحل رطباً للسبينوساد', phi: 'Bt ‏0 يوم بمراجع أمريكية؛ سبينوساد عنب: ' + PHI_UNKNOWN },
  ],
  eggplant: [
    { nameAr: 'أبامكتين / أزاديراكتين', nameEn: 'Abamectin / Azadirachtin', group: 'IRAC 6 / UN', moa: 'قنوات كلوريد / منظم نمو', targets: 'عناكب وذبابة بيضاء', warnings: 'أبامكتين سام للنحل والأسماك', phi: PHI_UNKNOWN },
  ],
  watermelon: [
    { nameAr: 'كبريت / أزاديراكتين', nameEn: 'Sulfur / Azadirachtin', group: 'FRAC M02 / IRAC UN', moa: 'تلامسي / منظم نمو', targets: 'بياض دقيقي ومن', warnings: 'حساسية قرعيات للكبريت بحر — ملصق فقط', phi: PHI_UNKNOWN },
  ],
  datepalm: [
    { nameAr: 'إيميداكلوبريد (مرجعياً فقط)', nameEn: 'Imidacloprid', group: 'IRAC 4A', moa: 'نيونيكوتينويد جهازي', targets: 'سوسة النخيل الحمراء ببرامج رسمية', warnings: 'سام جداً للنحل وملوث مائي — لا استخدام إلا ببرنامج رسمي وملصق مسجل، وتدوير خارج 4A', phi: 'تمر: ' + PHI_UNKNOWN },
  ],
  apple: [
    { nameAr: 'كلورانترانيليبرول / سبينوساد', nameEn: 'Chlorantraniliprole / Spinosad', group: 'IRAC 28 / 5', moa: 'دياميد / سبينوسين', targets: 'دودة ثمار التفاح', warnings: 'تدوير بين 28 و5 و11A، نحل رطباً', phi: 'تفاح: ' + PHI_UNKNOWN },
    { nameAr: 'كبريت / نحاس', nameEn: 'Sulfur / Copper', group: 'FRAC M02 / M01', moa: 'تلامسي وقائي', targets: 'جرب وبياض دقيقي وقائياً', warnings: 'حرق وتراكم تربة', phi: PHI_UNKNOWN },
  ],
};
export function activeIngredientsText(cropId: string): string {
  const list = ACTIVE_INGREDIENTS[cropId];
  if (!list) return 'المواد الفعالة المرجعية لهذا المحصول تُوثق من مصادر رسمية قبل عرضها؛ لا مادة تُسمى بلا مرجع. ' + AI_DISCLAIMER;
  return list.map(a => `• ${a.nameAr} (${a.nameEn}) — ${a.group}: ${a.moa}. ضد: ${a.targets}. تحذيرات: ${a.warnings}. فترة الأمان PHI: ${a.phi}.`).join('\n')
    + '\nالتدوير: لا تكرر نفس مجموعة IRAC/FRAC رشات متتالية؛ بدّل بين مجموعات مختلفة وادمج مكافحة زراعية وحيوية لتأخير المقاومة. الخلط: لا تخلط أي مادتين أو سماداً ورقياً إلا إن سمح ملصق المنتج المسجل صراحة واختبر توافقاً بكمية صغيرة.\n' + AI_DISCLAIMER;
}
