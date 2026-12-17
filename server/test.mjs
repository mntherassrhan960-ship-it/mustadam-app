// اختبار فعلي للخادم على قاعدة مؤقتة: تسجيل، دخول، دليل، سوق، برنامج، بوابة.
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { analyzeImages, assessImages, buildGeminiRequest, confidenceCap, parseGeminiResponse, visionProvider } from './vision.mjs';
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
  // أصناف التشخيص: 51 محصولاً + خيار غير معروف، موسومة غير موثقة/غير معتمدة
  const vars = await (await fetch(B + '/varieties?crop=olive')).json();
  check('أصناف الزيتون تشمل نبالي محسن وصوراني وكالاماتا', ['نبالي محسن','صوراني','كالاماتا'].every(v => vars.varieties.includes(v)) && vars.unknownOption.includes('غير معروف'));
  const allVars = await (await fetch(B + '/varieties')).json();
  check('أصناف لكل المحاصيل الـ51 موسومة غير معتمدة', Object.keys(allVars.varieties).length === 51 &&
    allVars.meta.status === 'unverified_unapproved' && allVars.meta.varieties >= 150);
  // تشخيص 3 صور + صنف وأعراض: بلا مفتاح = غير مربوط صريح، والسياق محفوظ/مردد
  const big = Buffer.alloc(30000, 7).toString('base64');
  const d3 = await post('/diagnoses', { crop: 'olive', variety: 'نبالي محسن', region: 'mafraq',
    track: 'traditional', plantAge: '20 سنة', symptoms: 'بقع دائرية على الورق منذ أسبوعين',
    images: [{ role: 'leaf_close', imageBase64: big, width: 1200, height: 900 },
      { role: 'whole_plant', imageBase64: big, width: 1200, height: 900 },
      { role: 'fruit_root', imageBase64: big, width: 1200, height: 900 }] });
  check('تشخيص 3 صور بصنف: غير مربوط بلا ثقة مخترعة', d3.status === 'vision_not_connected' &&
    d3.confidence === null && d3.variety === 'نبالي محسن' && d3.visionConnected === false);
  // محاكاة خدمة رؤية (مفتاح تجريبي محلي فقط): ثقة عالية مدعومة بعلامات واتساق وتفريقي
  process.env.VISION_API_URL = 'http://vision.invalid/analyze'; process.env.VISION_API_KEY = 'test-only';
  let mockChecked = false;
  const mock = (payload) => async (url, opts) => { const sent = JSON.parse(opts.body);
    if (!mockChecked) { mockChecked = true;
      check('المحاكاة تستلم 3 صور والصنف والأعراض', sent.images.length === 3 &&
        sent.variety === 'نبالي محسن' && sent.symptoms.includes('بقع')); }
    return { ok: true, json: async () => payload }; };
  const ctx = { crop: 'olive', variety: 'نبالي محسن', region: 'mafraq', track: 'traditional',
    symptoms: 'بقع دائرية', images: ['leaf_close','whole_plant','fruit_root'].map(role =>
      ({ role, imageBase64: big, width: 1200, height: 900, bytes: 30000 })) };
  const hi = await analyzeImages(ctx, mock({ category: 'fungal', confidence: 0.93,
    visibleSigns: ['بقع دائرية بنية بحواف صفراء', 'تساقط أوراق سفلية', 'لا إفراز بكتيري'],
    differential: [{ category: 'bacterial', reason: 'لا هالة مائية ولا إفراز' },
      { category: 'nutrient_deficiency', reason: 'البقع موضعية لا على العروق' }],
    consistentWithContext: true, needsMoreInfo: false, nextSteps: 'نظّف الأوراق المتساقطة وراجع مهندساً.' }));
  check('ثقة عالية فقط بأدلة كاملة (3 صور+3 علامات+تفريقي)', hi.status === 'analyzed' &&
    hi.confidence >= 0.8 && hi.confidenceLabel === 'عالية' && hi.categoryAr === 'فطري');
  // صورة واحدة وثقة مبالغ فيها من الخدمة: تُخفّض بسقف الأدلة ولا تُعرض عالية
  const capped = await analyzeImages({ ...ctx, images: [ctx.images[0]] }, mock({ category: 'fungal',
    confidence: 0.99, visibleSigns: ['بقعة واحدة'], differential: [],
    consistentWithContext: false, needsMoreInfo: false }));
  check('سقف ثقة: صورة واحدة لا تصنع «عالية»', capped.confidence < 0.8 &&
    capped.confidenceLabel !== 'عالية' && !!capped.confidenceCapped);
  // رد غامض/ناقص: طلب المزيد بدل جزم
  const vague = await analyzeImages(ctx, mock({ category: 'unknown', confidence: 0.4, visibleSigns: [] }));
  check('غموض: طلب صورة/معلومة إضافية بلا جزم', vague.needsMoreInfo === true &&
    vague.confidence === null && vague.requestedInfo.length > 0);
  delete process.env.VISION_API_URL; delete process.env.VISION_API_KEY;
  // محاكاة Gemini: مفتاح تجريبي محلي فقط، يتحقق من الرابط والترويسة والصور والمخطط
  process.env.GEMINI_API_KEY = 'test-only-not-real';
  check('مزود الرؤية Gemini عند ضبط مفتاحه', visionProvider() === 'gemini');
  const geminiPayload = { category: 'fungal', confidence: 0.9,
    visibleSigns: ['بقع دائرية بنية بحواف صفراء', 'تساقط أوراق سفلية'],
    differential: [{ category: 'bacterial', reason: 'لا إفراز ولا هالة مائية' }],
    consistentWithContext: true, needsMoreInfo: false, requestedInfo: [],
    nextSteps: 'نظّف الأوراق المتساقطة وراجع مهندساً قبل أي مكافحة.' };
  let geminiReq = null;
  const geminiMock = async (url, opts) => { geminiReq = { url, opts };
    return { ok: true, status: 200, json: async () => ({ candidates: [{ content:
      { parts: [{ text: JSON.stringify(geminiPayload) }] } }] }) }; };
  const g = await analyzeImages(ctx, geminiMock);
  const gBody = JSON.parse(geminiReq.opts.body);
  check('Gemini: رابط generativelanguage ونموذج Flash وترويسة x-goog-api-key',
    geminiReq.url.startsWith('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent') &&
    geminiReq.opts.headers['x-goog-api-key'] === 'test-only-not-real' &&
    !geminiReq.url.includes('test-only') && !geminiReq.opts.body.includes('test-only'));
  check('Gemini: 3 صور inlineData وسياق صنف/أعراض وJSON منظم',
    gBody.contents[0].parts.filter(p => p.inlineData).length === 3 &&
    gBody.contents[0].parts[0].text.includes('نبالي محسن') &&
    gBody.generationConfig.responseMimeType === 'application/json' &&
    !!gBody.generationConfig.responseSchema);
  check('Gemini: رد منظم يمر بالتحقق وسقف الثقة', g.provider === 'gemini' &&
    g.category === 'fungal' && g.confidence >= 0.8 && g.confidenceLabel === 'عالية');
  const gVague = await analyzeImages(ctx, async () => ({ ok: true, status: 200,
    json: async () => ({ candidates: [{ content: { parts: [{ text: 'لا أعرف' }] } }] }) }));
  check('Gemini: رد غير JSON = طلب المزيد بلا جزم', gVague.needsMoreInfo === true && gVague.confidence === null);
  let rateMsg = '';
  try { await analyzeImages(ctx, async () => ({ ok: false, status: 429, json: async () => ({}) })); }
  catch (e) { rateMsg = e.message; }
  check('Gemini: 429 حد معدل الطبقة المجانية موسوم', rateMsg.includes('429'));
  check('بناء/تحليل طلب Gemini وحدات', buildGeminiRequest(ctx).contents[0].parts.length === 4 &&
    parseGeminiResponse({ candidates: [{ content: { parts: [{ text: '{"a":1}' }] } }] }).a === 1);
  delete process.env.GEMINI_API_KEY;
  check('بلا أي مفتاح: لا مزود رؤية', visionProvider() === null);
  check('فحص جودة: صورة صغيرة غير صالحة', assessImages([{ role: 'leaf_close', bytes: 100 }]).usable === false);
  check('سقف الثقة يرتفع بالأدلة فقط', confidenceCap({ imageCount: 3, signsCount: 3, consistent: true, hasDifferential: true, qualityIssues: 0 }) >= 0.8 &&
    confidenceCap({ imageCount: 1, signsCount: 1, consistent: false, hasDifferential: false, qualityIssues: 1 }) < 0.6);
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
  // شركات: صفحة جهة بلا منتجات موثقة بعد + فوائد وإدراج مجاني بالإطلاق
  const comp1 = await (await fetch(B + '/directory/1')).json();
  check('صفحة شركة: بيانات منشورة ولا منتجات موثقة بعد', comp1.entity.id === 1 &&
    comp1.products.length === 0 && comp1.productsNote.includes('لا منتجات موثقة بعد') &&
    comp1.confirmation.includes('غير مؤكدة') && comp1.payment.includes('لا دفع إلكتروني'));
  const benefits = await (await fetch(B + '/companies/benefits')).json();
  check('فوائد الشركات: إدراج مجاني وطلبات مباشرة وحدود صريحة',
    benefits.benefits.some(b => b.includes('مجاني')) &&
    benefits.benefits.some(b => b.includes('واتساب')) &&
    benefits.limits.some(b => b.includes('لا دفع إلكتروني')));
  // منتجات اختبار محلية فقط في قاعدة الاختبار المؤقتة (لا بيانات إنتاج)
  const { DatabaseSync } = await import('node:sqlite');
  const tdb = new DatabaseSync(join(dir, 't.sqlite'));
  const insP = tdb.prepare(`INSERT INTO company_products(entity_id,name,kind,unit,price_jd,
    price_source,documented,status,created_at,updated_at) VALUES (1,?,?,?,?,?,1,'published',?,?)`);
  const fertId = Number(insP.run('سماد اختبار محلي', 'fertilizer', 'كيس 25كغ', 10,
    'اختبار محلي — مصدر تجريبي', new Date().toISOString(), new Date().toISOString()).lastInsertRowid);
  const pestId = Number(insP.run('مبيد اختبار بلا تسجيل', 'pesticide', 'لتر', 20,
    'اختبار محلي — مصدر تجريبي', new Date().toISOString(), new Date().toISOString()).lastInsertRowid);
  tdb.close();
  const comp2 = await (await fetch(B + '/directory/1')).json();
  const fert = comp2.products.find(p => p.id === fertId);
  const pestP = comp2.products.find(p => p.id === pestId);
  check('منتج موثق قابل للشراء بسعره ومصدره', fert.purchasable === true && fert.priceJd === 10);
  check('مبيد بلا قيد تسجيل محجوب وسعره مخفي', pestP.purchasable === false &&
    pestP.priceJd === null && pestP.blockedReasons.some(r => r.includes('بوابة المكافحة')));
  const ord1 = await post('/orders', { entityId: 1, items: [{ productId: fertId, quantity: 2 }],
    customerName: 'عميل اختبار', customerPhone: '0790000000', region: 'المفرق' });
  check('طلب شراء محفوظ ومجهز بقناة، بلا ادعاء إرسال أو دفع', ord1.id > 0 && ord1.kind === 'purchase' &&
    ['email', 'whatsapp'].includes(ord1.channel) && ord1.note.includes('لم يُرسل') &&
    ord1.payment.includes('لا دفع إلكتروني') && ord1.messageText.includes('سماد اختبار محلي × 2'));
  const ordBlocked = await fetch(B + '/orders', { method: 'POST', headers: H,
    body: JSON.stringify({ entityId: 1, items: [{ productId: pestId, quantity: 1 }],
      customerName: 'عميل اختبار', customerPhone: '0790000000' }) });
  check('طلب شراء مبيد محجوب يُرفض 403', ordBlocked.status === 403);
  const ord2 = await post('/orders', { entityId: 2, items: [{ name: 'سماد عضوي مخمر', quantity: 10 }],
    customerName: 'عميل اختبار', customerPhone: '0790000000', region: 'إربد', note: 'توصيل للمزرعة' });
  check('طلب عرض سعر باسم حر محفوظ ومجهز', ord2.id > 0 && ord2.kind === 'quote' &&
    ord2.messageText.includes('أرجو السعر والتوفر'));
  const ordBad = await fetch(B + '/orders', { method: 'POST', headers: H,
    body: JSON.stringify({ entityId: 1, items: [{ name: 'x', quantity: 1 }] }) });
  check('طلب بلا اسم/هاتف عميل يُرفض', ordBad.status === 400);
  const myOrders = await (await fetch(B + '/orders', { headers: { authorization: `Bearer ${reg.token}` } })).json();
  check('طلباتي محفوظة على الخادم', myOrders.orders.length === 2);
  const listing = await post('/company-listing-requests', { companyName: 'شركة اختبار محلية',
    activity: 'أسمدة', region: 'المفرق', email: 'test-company@example.jo',
    whatsapp: '0790000000', contactPerson: 'مسؤول اختبار' }, { 'content-type': 'application/json' });
  check('طلب إدراج شركة بانتظار مراجعة المالك لا تلقائي', listing.id > 0 &&
    listing.status === 'pending_owner_review' && listing.note.includes('لا إدراج تلقائي'));
} finally { srv.kill(); }
console.log(fails ? `${fails} فشل` : 'كل اختبارات الخادم ناجحة');
process.exit(fails ? 1 : 0);
