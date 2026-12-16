// اختبار فعلي للخادم على قاعدة مؤقتة: تسجيل، دخول، دليل، سوق، برنامج، بوابة.
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const dir = mkdtempSync(join(tmpdir(), 'mustadam-test-'));
const env = { ...process.env, PORT: '18787', MUSTADAM_DB: join(dir, 't.sqlite') };
const srv = spawn('node', ['server/index.mjs'], { env, stdio: 'pipe' });
const B = 'http://localhost:18787';
const wait = async () => { for (let i = 0; i < 50; i++) {
  try { if ((await fetch(B + '/health')).ok) return; } catch {} await new Promise(r => setTimeout(r, 200)); }
  throw new Error('server did not start'); };
let fails = 0;
const check = (name, cond) => { console.log(cond ? '✓' : '✗', name); if (!cond) fails++; };
try {
  await wait();
  const reg = await (await fetch(B + '/auth/register', { method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'test@mustadam.jo', password: 'test-password-1', name: 'مستخدم تجريبي محلي' }) })).json();
  check('تسجيل مستخدم تجريبي + جلسة', !!reg.token);
  const me = await (await fetch(B + '/auth/me', { headers: { authorization: `Bearer ${reg.token}` } })).json();
  check('الجلسة تعمل', me.email === 'test@mustadam.jo');
  const bad = await fetch(B + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'test@mustadam.jo', password: 'wrong-password' }) });
  check('كلمة سر خاطئة تُرفض', bad.status === 401);
  const dir47 = await (await fetch(B + '/directory')).json();
  check('الدليل 47 جهة', dir47.entities.length === 47);
  const donors = await (await fetch(B + '/directory?category=donor')).json();
  check('المانحة 4', donors.entities.length === 4);
  const market = await (await fetch(B + '/market/latest')).json();
  check('نشرة السوق 2026-12-15 و16 صنفاً', market.bulletin.bulletin_date === '2026-12-15' && market.items.length === 16);
  const prog = await (await fetch(B + '/programs?crop=olive&region=mafraq')).json();
  check('زيتون المفرق: 4 قيد المراجعة، صفر معتمد', prog.approvals.length === 4 &&
    prog.approvals.every(a => a.label === 'إرشادي غير معتمد'));
  check('احتياجات الزيتون 3 موثقة المرجع غير معتمدة', prog.nutrientNeeds.length === 3 && prog.nutrientNeeds.every(n => n.review_status === 'documented_unapproved' && n.reference));
  const gate = await (await fetch(B + '/pest-control?crop=olive&pest=peacock-spot')).json();
  check('بوابة المكافحة محجوبة بلا تسجيلات', gate.recommendations.length === 0 && gate.blocked.length > 0);
  const regions = await (await fetch(B + '/regions')).json();
  check('17 منطقة أردنية', regions.regions.length === 17);
  const jerash = await (await fetch(B + '/regions/jerash/climate')).json();
  check('مناخ جرش فارغ موسوم', jerash.status === 'missing' && jerash.rain_mm === null);

  const H = { 'content-type': 'application/json', authorization: `Bearer ${reg.token}` };
  const post = async (p, b, h = H) => (await fetch(B + p, { method: 'POST', headers: h, body: JSON.stringify(b) })).json();
  // محرك: بلا قيم احتياج موثقة = لا رقم مخترع
  const rec1 = await post('/programs/recommendation', { crop: 'olive', region: 'mafraq', track: 'traditional',
    environment: 'rainfed', mode: 'quick', treeAgeYears: 'unknown', targetYieldKgPerDunum: 'unknown' });
  check('محرك بعلي بلا احتياج موثق: نطاق مشروط موسوم', rec1.recommendation.label === 'إرشادي غير معتمد' &&
    rec1.recommendation.nutrients.N.need === null && rec1.recommendation.irrigation.litres === null &&
    rec1.recommendation.missingData.length >= 3);
  // محرك بمدخل مهندس مرجعي + تحاليل: حساب فعلي وفائض وحد عضوي
  const rec2 = await post('/programs/recommendation', { crop: 'olive', region: 'mafraq', track: 'traditional',
    environment: 'irrigated', mode: 'advanced', areaDunum: 10, treeAgeYears: 15, targetYieldKgPerDunum: 800,
    needOverride: { N: [10, 14], P2O5: [4, 6], K2O: [8, 12], reference: 'اختبار محلي — مدخل مهندس تجريبي' },
    soilAnalysis: { N: 3, P2O5: 7, K2O: 2 }, irrigationLitresPerDunum: 400000,
    waterAnalysisMgL: { N: 5, P2O5: 0, K2O: 2 },
    organic: { type: 'sheep', kgPerDunum: 500, compositionPct: { N: 1.2, P2O5: 0.6, K2O: 1.0 },
      availabilityPct: 50, residualPct: [20, 10] } });
  const n2 = rec2.recommendation.nutrients;
  check('محرك مروي بتحليل: متبقي N محسوب (10..14 -3 -2 -3)', n2.N.remainingToApply.min === 2 && n2.N.remainingToApply.max === 6);
  check('فحص فائض P2O5', n2.P2O5.excess === true);
  check('حد آمن للعضوي وأثر متبقٍ', rec2.recommendation.organicSafeLimit.maxKgPerDunum > 0 &&
    rec2.recommendation.residual.nextSeasonPct === 20);
  check('توصية محفوظة بإصدار محرك', rec2.id > 0 && rec2.recommendation.engineVersion.startsWith('budget-'));
  // عضوي مجهول التركيب
  const rec3 = await post('/programs/recommendation', { crop: 'tomato', region: 'ghor', track: 'organic',
    environment: 'greenhouse', mode: 'quick',
    needOverride: { N: [20, 30], P2O5: [10, 15], K2O: [25, 35], reference: 'اختبار محلي' },
    organic: { type: 'mixed', kgPerDunum: 1000, compositionPct: 'unknown', availabilityPct: 'unknown' } });
  check('عضوي مجهول: تحذير لا حد رقمي', rec3.recommendation.organicSafeLimit === null &&
    rec3.recommendation.warnings.length > 0);
  const badRegion = await fetch(B + '/programs/recommendation', { method: 'POST', headers: H,
    body: JSON.stringify({ crop: 'olive', region: 'hail' }) });
  check('منطقة غير أردنية تُرفض', badRegion.status === 400);
  // تشخيص: صورة صغيرة تُرفض الجزم، وكبيرة تُحفظ بلا نتيجة وهمية
  const d1 = await post('/diagnoses', { crop: 'olive', region: 'mafraq', imageBase64: Buffer.alloc(100).toString('base64') });
  check('تشخيص صورة غير واضحة: رفض جزم', d1.status === 'image_too_small_or_unclear' && d1.confidence === null);
  const d2 = await post('/diagnoses', { crop: 'olive', region: 'mafraq', imageBase64: Buffer.alloc(30000, 7).toString('base64') });
  check('تشخيص: رؤية غير مربوطة موسومة، لا مبيد مسمى', d2.status === 'vision_not_connected' && d2.category === 'unknown');
  // طقس حي أو خطأ صادق
  const wres = await fetch(B + '/weather?region=mafraq'); const w = await wres.json();
  check('طقس المفرق: أيام وET0 أو خطأ صادق', wres.status === 502 || (w.days.length >= 5 && 'et0Mm' in w.days[0]));
  const wbad = await fetch(B + '/weather?region=hail');
  check('طقس منطقة غير أردنية يُرفض', wbad.status === 400);
  // إعدادات إشعارات وبستاني ومجتمع وإعلانات واسأل مهندس ومكتبة
  check('إعدادات إشعارات تُحفظ', (await post('/notification-settings', { region: 'mafraq', frost: true, heat: true, wind: false, marketItems: ['بندورة'] })).ok === true);
  const orch = await post('/orchards', { name: 'بستان اختبار', crop: 'olive', region: 'mafraq', areaDunum: 10 });
  check('بستاني: إضافة بستان وسجل', orch.id > 0 && (await post('/orchard-records', { orchardId: orch.id, kind: 'pruning', details: 'تقليم اختبار' })).id > 0);
  check('مجتمع وإعلانات واسأل مهندس', (await post('/community', { title: 'تجربة', body: 'نص' })).id > 0 &&
    (await post('/ads', { title: 'سماد', body: 'للبيع', priceJd: 10 })).id > 0 &&
    (await post('/ask-engineer', { question: 'سؤال اختبار؟', crop: 'olive' })).status === 'open');
  const lib = await (await fetch(B + '/library')).json();
  check('مكتبة فارغة موسومة', lib.items.length === 0 && lib.note.includes('فارغة'));
} finally { srv.kill(); }
console.log(fails ? `${fails} فشل` : 'كل اختبارات الخادم ناجحة');
process.exit(fails ? 1 : 0);
