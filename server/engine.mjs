// محرك ميزانية العناصر — «مستدام» المرحلة 2.
// مبدأ صارم: لا قيمة مخترعة. الاحتياج من جدول nutrient_needs الموثق فقط،
// أو نطاق يدخله المهندس صراحة مع مرجعه (يُوسم كمدخل مهندس لا كمرجع منقول).
// أي مساهمة غير مقاسة = نطاق [0, الأعلى الممكن] مع تحذير، لا رقم دقيق.
export const ENGINE_VERSION = 'budget-2.0.0';
const NUTRIENTS = ['N', 'P2O5', 'K2O'];
const r2 = (x) => Math.round(x * 100) / 100;
const range = (min, max, unit) => ({ min: r2(Math.max(0, min)), max: r2(Math.max(0, max)), unit });

/**
 * inputs: { crop, region, track, environment, mode:'quick'|'advanced',
 *   areaDunum, treeAgeYears|'unknown', targetYieldKgPerDunum|'unknown',
 *   needOverride?: {N:[min,max],..., reference},   // مدخل مهندس موثق المرجع
 *   soilAnalysis?: {N,P2O5,K2O} كغ/دونم متاح مقاس | 'unknown',
 *   irrigationLitresPerDunum?, waterAnalysisMgL?: {N,P2O5,K2O}|'unknown',
 *   organic?: {type, kgPerDunum, compositionPct?:{N,P2O5,K2O}|'unknown',
 *              availabilityPct?: number|'unknown', residualPct?: [s2,s3]|'unknown'} }
 * needs: صفوف nutrient_needs للمحصول. approval: صف الاعتماد للتركيب بالضبط أو null.
 */
export function computeBudget(inputs, needs, approval) {
  const missing = [], assumptions = [], warnings = [];
  const rainfed = inputs.environment === 'rainfed';
  const area = Number(inputs.areaDunum) > 0 ? Number(inputs.areaDunum) : 1;
  if (!(Number(inputs.areaDunum) > 0)) { missing.push('المساحة بالدونم'); assumptions.push('حُسبت النتائج لكل دونم واحد'); }
  if (inputs.treeAgeYears === 'unknown' || inputs.treeAgeYears == null) missing.push('عمر الأشجار/مرحلة النمو');
  if (inputs.targetYieldKgPerDunum === 'unknown' || inputs.targetYieldKgPerDunum == null) missing.push('الإنتاج المستهدف');
  if (rainfed && inputs.irrigationLitresPerDunum) warnings.push('اختيار بعلي: أُهملت لترات الري — لا ري في البعل');
  if (!rainfed && !(Number(inputs.irrigationLitresPerDunum) > 0)) missing.push('كمية الري باللتر/دونم');

  const needOf = (n) => {
    const row = needs.find((x) => x.nutrient === n && x.min_value != null && x.max_value != null);
    if (row) return { min: row.min_value, max: row.max_value, source: row.reference || 'جدول الاحتياجات', documented: !!row.reference };
    const o = inputs.needOverride?.[n];
    if (Array.isArray(o) && inputs.needOverride.reference)
      return { min: o[0], max: o[1], source: `مدخل مهندس: ${inputs.needOverride.reference}`, documented: false };
    return null;
  };

  const org = inputs.organic;
  const orgTotal = {}; // كغ عنصر/دونم في السماد العضوي قبل الإتاحة
  if (org?.kgPerDunum > 0) {
    if (org.compositionPct && org.compositionPct !== 'unknown') {
      for (const n of NUTRIENTS) orgTotal[n] = org.kgPerDunum * (Number(org.compositionPct[n]) || 0) / 100;
    } else missing.push(`تركيب السماد العضوي (${org.type || 'غير محدد'}) غير مقاس — مساهمته نطاق مشروط`);
    if (org.availabilityPct === 'unknown' || org.availabilityPct == null)
      missing.push('نسبة إتاحة العناصر من العضوي هذا الموسم غير معلنة');
    if (!org.residualPct || org.residualPct === 'unknown')
      missing.push('الأثر المتبقي للعضوي في الموسمين التاليين غير معلن');
  }
  const avail = org && org.availabilityPct !== 'unknown' && org.availabilityPct != null
    ? [org.availabilityPct / 100, org.availabilityPct / 100] : [0, 1];

  const nutrients = {};
  for (const n of NUTRIENTS) {
    const need = needOf(n);
    if (!need) { missing.push(`قيمة احتياج ${n} الموثقة غير منقولة بعد`);
      nutrients[n] = { need: null, status: 'missing_documented_need',
        note: 'لا رقم مخترع — يلزم تصدير موثق لقيم الاحتياجات أو إدخال مهندس بمرجع' };
      continue; }
    // مساهمات: تربة مقاسة أو مجهولة [0, need.max]؛ ماء = لتر × ملغ/لتر ÷ 1e6 كغ
    let soil;
    if (inputs.soilAnalysis && inputs.soilAnalysis !== 'unknown' && inputs.soilAnalysis[n] != null)
      soil = [Number(inputs.soilAnalysis[n]), Number(inputs.soilAnalysis[n])];
    else { soil = [0, need.max]; if (!missing.includes('تحليل تربة رقمي')) missing.push('تحليل تربة رقمي'); }
    let water = [0, 0];
    if (!rainfed && Number(inputs.irrigationLitresPerDunum) > 0) {
      const mg = inputs.waterAnalysisMgL && inputs.waterAnalysisMgL !== 'unknown'
        ? inputs.waterAnalysisMgL[n] : null;
      if (mg != null) { const kg = inputs.irrigationLitresPerDunum * mg / 1e6; water = [kg, kg]; }
      else if (!missing.includes('تحليل ماء ري رقمي')) missing.push('تحليل ماء ري رقمي');
    }
    let organic = [0, 0];
    if (org?.kgPerDunum > 0) {
      const total = orgTotal[n] != null ? [orgTotal[n], orgTotal[n]] : [0, need.max];
      organic = [total[0] * avail[0], total[1] * avail[1]];
    }
    const contrib = [soil[0] + water[0] + organic[0], soil[1] + water[1] + organic[1]];
    const remaining = range(need.min - contrib[1], need.max - contrib[0], 'كغ/دونم/موسم');
    const excess = contrib[0] > need.max;
    if (excess) warnings.push(`فائض ${n}: المساهمات المؤكدة تتجاوز أعلى الاحتياج — لا إضافة معدنية`);
    nutrients[n] = {
      need: { ...range(need.min, need.max, 'كغ/دونم/موسم'), source: need.source, documented: need.documented },
      contributionsKgPerDunum: { soil: range(...soil, 'كغ/دونم'), water: range(...water, 'كغ/دونم'),
        organic: range(...organic, 'كغ/دونم') },
      remainingToApply: remaining,
      remainingForArea: range(remaining.min * area, remaining.max * area, 'كغ للمزرعة/موسم'),
      excess,
    };
  }

  // حد آمن للعضوي: لا يتجاوز أعلى احتياج N بمساهمته المؤكدة؛ بلا تركيب مقاس لا حد رقمي.
  let organicSafeLimit = null;
  if (org?.kgPerDunum > 0) {
    const nNeed = needOf('N');
    if (nNeed && org.compositionPct?.N > 0 && avail[1] > 0)
      organicSafeLimit = { maxKgPerDunum: r2(nNeed.max / (org.compositionPct.N / 100 * avail[1])),
        basis: 'أعلى احتياج N ÷ (تركيب N المعلن × الإتاحة المعلنة)',
        exceeded: org.kgPerDunum > nNeed.max / (org.compositionPct.N / 100 * avail[1]) };
    else warnings.push('لا حد آمن رقمي للعضوي دون تركيب وإتاحة معلنين — لا تُزاد الكمية دون تحليل');
    if (organicSafeLimit?.exceeded) warnings.push('كمية العضوي تتجاوز الحد الآمن المحسوب لعنصر N');
  }
  const residual = org?.kgPerDunum > 0 && Array.isArray(org.residualPct)
    ? { nextSeasonPct: org.residualPct[0], seasonAfterPct: org.residualPct[1],
        note: 'نسب معلنة من المدخل، تُخصم من احتياج الموسمين التاليين عند حسابهما' }
    : { nextSeasonPct: null, seasonAfterPct: null, note: 'أثر متبقٍ غير معلن — يُوسم ولا يُفترض' };

  const approved = approval?.state === 'approved' && approval.signed_by && approval.signed_at;
  const documentedNeeds = NUTRIENTS.every((n) => nutrients[n].need?.documented);
  const confidence = !documentedNeeds ? 'منخفضة — قيم احتياج غير موثقة المرجع'
    : missing.length ? 'متوسطة — بيانات ناقصة موسومة' : 'عالية ضمن المدخلات المعلنة';
  return {
    engineVersion: ENGINE_VERSION, crop: inputs.crop, region: inputs.region,
    track: inputs.track, environment: inputs.environment, mode: inputs.mode || 'quick',
    approvalState: approval?.state || 'draft',
    label: approved ? `معتمد بتوقيع ${approval.signed_by}` : 'إرشادي غير معتمد',
    nutrients, organicSafeLimit, residual,
    irrigation: rainfed ? { litres: null, note: 'بعلي — لا لترات ري' }
      : { litresPerDunum: Number(inputs.irrigationLitresPerDunum) || null },
    units: { irrigation: 'لتر', fertilizer: 'كغ', area: 'دونم' }, greenhouse: '45×9م',
    assumptions, missingData: [...new Set(missing)], warnings, confidence,
    validity: 'صالحة لهذا التركيب والمدخلات فقط؛ أي تغيير جرعة/مرحلة/مادة يعيد البرنامج للمراجعة',
  };
}
