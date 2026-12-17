// خادم «مستدام» — Node بلا تبعيات خارجية. التشغيل: npm run server (منفذ 8787).
import { createServer } from 'node:http';
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { db, getMeta } from './db.mjs';
import { computeBudget } from './engine.mjs';
import { fetchWeather, REGION_COORDS } from './weather.mjs';
import { analyzeImages, visionConfigured } from './vision.mjs';
import varietiesSeed from './seed/varieties.json' with { type: 'json' };

const PORT = Number(process.env.PORT || 8787);
const now = () => new Date().toISOString();
const hashPw = (pw) => { const s = randomBytes(16).toString('hex');
  return `scrypt:${s}:${scryptSync(pw, s, 64).toString('hex')}`; };
function checkPw(pw, stored) { const [, s, h] = stored.split(':');
  return timingSafeEqual(Buffer.from(h, 'hex'), scryptSync(pw, s, 64)); }
const tokenHash = (t) => createHash('sha256').update(t).digest('hex');

function send(res, code, obj) { const b = JSON.stringify(obj);
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8',
    'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type,authorization',
    'access-control-allow-methods': 'GET,POST,OPTIONS' }); res.end(b); }
async function body(req) { let s = ''; for await (const c of req) { s += c; if (s.length > 24e6) /* حتى 3 صور تشخيص */ throw new Error('الحجم أكبر من المسموح'); }
  try { return JSON.parse(s || '{}'); } catch { return {}; } }
function authUser(req) { const t = (req.headers.authorization || '').replace(/^Bearer /, '');
  if (!t) return null;
  return db.prepare(`SELECT u.id,u.email,u.name,u.role FROM sessions s JOIN users u ON u.id=s.user_id
    WHERE s.token_hash=? AND s.expires_at>?`).get(tokenHash(t), now()) || null; }
function newSession(userId) { const t = randomBytes(32).toString('hex');
  db.prepare('INSERT INTO sessions VALUES (?,?,?,?)')
    .run(tokenHash(t), userId, now(), new Date(Date.now() + 30 * 864e5).toISOString());
  return t; }

// بوابة المكافحة (نفس قواعد src/core/rules.ts): أي نقص = حجب، ولا يُسمّى مادة.
function gateReasons(r) { const x = [];
  if (!r.verified) x.push('غير متحقق من التسجيل المحلي');
  if (!r.registration_number) x.push('رقم التسجيل الأردني مفقود');
  if (!r.label_dose_text) x.push('نص جرعة الملصق مفقود');
  if (r.phi_days == null) x.push('فترة الأمان قبل القطف (PHI) غير موثقة');
  if (r.rei_hours == null) x.push('فترة إعادة الدخول (REI) غير موثقة');
  if (!r.moa_group) x.push('مجموعة آلية التأثير غير موثقة');
  if (!r.valid_until || r.valid_until < now().slice(0, 10)) x.push('صلاحية التسجيل منتهية أو غير موثقة');
  return x; }

// منتج قابل للشراء فقط إن كان منشوراً وموثق المصدر؛ والمبيد فوق ذلك يحتاج
// قيد تسجيل أردنياً يجتاز بوابة المكافحة كاملة. غير ذلك محجوب مع السبب.
function productGate(p) { const x = [];
  if (p.status !== 'published') x.push('غير منشور بعد — بانتظار مراجعة المالك');
  if (!p.documented || !p.price_source) x.push('السعر/المنتج غير موثق المصدر بعد');
  if (p.kind === 'pesticide') {
    const r = p.pesticide_registration_id
      ? db.prepare('SELECT * FROM pesticide_registrations WHERE id=?').get(p.pesticide_registration_id) : null;
    if (!r) x.push('لا قيد تسجيل أردني موثق من ملصق حالي — بوابة المكافحة');
    else x.push(...gateReasons(r)); }
  return x; }
const publicProduct = (p) => { const blocked = productGate(p);
  return { id: p.id, name: p.name, kind: p.kind, unit: p.unit,
    priceJd: blocked.length ? null : p.price_jd, priceSource: p.price_source,
    purchasable: blocked.length === 0, blockedReasons: blocked }; };
// قناة تواصل الشركة من بيانات منشورة فقط: بريد، أو واتساب لرقم أردني خلوي.
function companyChannel(e) {
  const digits = String(e.phone || '').replace(/\D/g, '');
  const mobile = /^07\d{8}$/.test(digits) ? '962' + digits.slice(1)
    : /^9627\d{8}$/.test(digits) ? digits : null;
  return { email: e.email && e.email.includes('@') ? e.email : null,
    whatsapp: mobile ? `https://wa.me/${mobile}` : null, phone: e.phone || null }; }

const routes = {
  'GET /health': (req, res) => send(res, 200, { ok: true, app: 'مستدام', scope: 'الأردن فقط' }),
  'POST /auth/register': async (req, res) => { const { email, password, name } = await body(req);
    if (!email?.includes('@') || !password || password.length < 8)
      return send(res, 400, { error: 'بريد صحيح وكلمة سر 8 أحرف على الأقل' });
    try { const r = db.prepare('INSERT INTO users(email,name,password_hash,created_at) VALUES (?,?,?,?)')
        .run(email.toLowerCase(), name || null, hashPw(password), now());
      send(res, 201, { token: newSession(Number(r.lastInsertRowid)), email: email.toLowerCase() });
    } catch { send(res, 409, { error: 'البريد مسجل مسبقاً' }); } },
  'POST /auth/login': async (req, res) => { const { email, password } = await body(req);
    const u = db.prepare('SELECT * FROM users WHERE email=?').get((email || '').toLowerCase());
    if (!u || !password || !checkPw(password, u.password_hash))
      return send(res, 401, { error: 'بيانات الدخول غير صحيحة' });
    send(res, 200, { token: newSession(u.id), email: u.email, name: u.name, role: u.role }); },
  'GET /auth/me': (req, res) => { const u = authUser(req);
    u ? send(res, 200, u) : send(res, 401, { error: 'غير مسجل الدخول' }); },
  'GET /regions': (req, res) => send(res, 200, { regions: db.prepare('SELECT * FROM regions').all() }),
  'GET /crops': (req, res) => send(res, 200, { crops: db.prepare('SELECT * FROM crops ORDER BY rank, name_ar').all() }),
  'GET /varieties': (req, res, q) => { const crop = q.get('crop') || '';
    send(res, 200, { crop: crop || null,
      varieties: crop ? (varietiesSeed.varieties[crop] || []) : varietiesSeed.varieties,
      unknownOption: 'غير معروف/أخرى', meta: varietiesSeed.meta }); },
  'GET /directory': (req, res, q) => { const g = q.get('category');
    const rows = g ? db.prepare('SELECT * FROM directory_entities WHERE grp=?').all(g)
                   : db.prepare('SELECT * FROM directory_entities').all();
    send(res, 200, { entities: rows, note: 'غير مؤكدة مباشرة من المالك بعد ما لم تُعلَّم verified' }); },
  'GET /market/latest': (req, res) => { const b = db.prepare(
      'SELECT * FROM market_bulletins ORDER BY bulletin_date DESC LIMIT 1').get();
    if (!b) return send(res, 404, { error: 'لا نشرة بعد' });
    const items = db.prepare('SELECT * FROM market_items WHERE bulletin_id=?').all(b.id);
    const ageDays = Math.floor((Date.now() - new Date(b.bulletin_date)) / 864e5);
    send(res, 200, { bulletin: b, items, unit: 'قرش/كغ', ageDays,
      staleWarning: ageDays > 2 ? `النشرة عمرها ${ageDays} يوم — تحقق قبل الاعتماد عليها` : null }); },
  'GET /programs': (req, res, q) => { const crop = q.get('crop') || 'olive', region = q.get('region') || 'mafraq';
    const approvals = db.prepare('SELECT * FROM program_approvals WHERE crop_id=? AND region_key=?').all(crop, region);
    const needs = db.prepare('SELECT * FROM nutrient_needs WHERE crop_id=?').all(crop);
    send(res, 200, { crop, region, approvals: approvals.map(a => ({ ...a,
        label: a.state === 'approved' && a.signed_by && a.signed_at
          ? `معتمد بتوقيع ${a.signed_by}` : 'إرشادي غير معتمد' })),
      nutrientNeeds: needs,
      missingData: needs.length ? [] : ['قيم الاحتياجات الغذائية غير منقولة بعد (تصدير موثق مطلوب) — لا أرقام مخترعة'],
      units: { irrigation: 'لتر', fertilizer: 'كغ', area: 'دونم' }, greenhouse: '45×9م' }); },
  'GET /pest-control': (req, res, q) => { const crop = q.get('crop') || '', pest = q.get('pest') || '';
    const rows = db.prepare('SELECT * FROM pesticide_registrations WHERE crop_id=? AND pest=?').all(crop, pest);
    const allowed = rows.filter(r => gateReasons(r).length === 0);
    send(res, 200, { crop, pest, registrations: rows.length,
      recommendations: allowed.map(r => ({ product: r.product, labelDoseText: r.label_dose_text,
        phiDays: r.phi_days, reiHours: r.rei_hours, moaGroup: r.moa_group })),
      blocked: allowed.length ? [] : ['غير متحقق من التسجيل المحلي — لا مادة تُعرض كتوصية مؤكدة دون تسجيل أردني موثق وفترة أمان'] }); },
  'GET /notifications': (req, res) => { const u = authUser(req);
    if (!u) return send(res, 401, { error: 'غير مسجل الدخول' });
    send(res, 200, { notifications: db.prepare(
      'SELECT * FROM notifications WHERE user_id=? ORDER BY id DESC').all(u.id) }); },
  'GET /reference-summary': (req, res) => send(res, 200, getMeta()),
  'POST /programs/recommendation': async (req, res) => { const inputs = await body(req);
    if (!db.prepare('SELECT key FROM regions WHERE key=?').get(inputs.region || ''))
      return send(res, 400, { error: 'منطقة غير أردنية — النطاق الأردن فقط (17 منطقة)' });
    if (!db.prepare('SELECT id FROM crops WHERE id=?').get(inputs.crop || ''))
      return send(res, 400, { error: 'محصول غير موجود في الكتالوج' });
    const needs = db.prepare('SELECT * FROM nutrient_needs WHERE crop_id=?').all(inputs.crop);
    const approval = db.prepare(`SELECT * FROM program_approvals WHERE crop_id=? AND region_key=?
      AND track=? AND environment=?`).get(inputs.crop, inputs.region,
      inputs.track || 'traditional', inputs.environment || 'irrigated') || null;
    const result = computeBudget(inputs, needs, approval);
    const u = authUser(req);
    const saved = db.prepare(`INSERT INTO recommendations(user_id,crop_id,region_key,track,environment,
      engine_version,inputs_json,result_json,label,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)`)
      .run(u?.id || null, inputs.crop, inputs.region, inputs.track || 'traditional',
        inputs.environment || 'irrigated', result.engineVersion,
        JSON.stringify(inputs), JSON.stringify(result), result.label, now());
    send(res, 201, { id: Number(saved.lastInsertRowid), recommendation: result }); },
  'GET /programs/recommendations': (req, res) => { const u = authUser(req);
    if (!u) return send(res, 401, { error: 'غير مسجل الدخول' });
    send(res, 200, { recommendations: db.prepare(
      'SELECT id,crop_id,region_key,track,environment,engine_version,label,created_at FROM recommendations WHERE user_id=? ORDER BY id DESC').all(u.id) }); },
  'POST /farm-profile': async (req, res) => { const u = authUser(req);
    if (!u) return send(res, 401, { error: 'غير مسجل الدخول' });
    const p = await body(req);
    db.prepare('INSERT OR REPLACE INTO farm_profiles VALUES (?,?,?)').run(u.id, JSON.stringify(p), now());
    send(res, 200, { ok: true, mode: p.mode || 'quick' }); },
  'GET /farm-profile': (req, res) => { const u = authUser(req);
    if (!u) return send(res, 401, { error: 'غير مسجل الدخول' });
    const r = db.prepare('SELECT profile_json FROM farm_profiles WHERE user_id=?').get(u.id);
    send(res, 200, { profile: r ? JSON.parse(r.profile_json) : null }); },
  // تشخيص بالصورة: حتى 3 صور (ورقة قريبة/نبات كامل/ثمرة-جذر) + محصول وصنف ومنطقة
  // وعمر ومسار وأعراض. الرؤية تعمل فقط بمفتاح عند الاستضافة؛ دونها وسم صريح بلا وهم.
  'POST /diagnoses': async (req, res) => { const u = authUser(req);
    const b = await body(req);
    const raw = Array.isArray(b.images) && b.images.length ? b.images.slice(0, 3)
      : b.imageBase64 ? [{ role: 'leaf_close', imageBase64: b.imageBase64 }] : [];
    const images = raw.map(im => { const img = typeof im.imageBase64 === 'string'
        ? im.imageBase64.replace(/^data:[^,]+,/, '') : '';
      const bytes = img ? Buffer.from(img, 'base64') : null;
      return { role: im.role || 'leaf_close', imageBase64: img,
        width: im.width || null, height: im.height || null,
        bytes: bytes ? bytes.length : 0, buf: bytes }; });
    const variety = typeof b.variety === 'string' && b.variety.trim() ? b.variety.trim() : null;
    const symptoms = typeof b.symptoms === 'string' && b.symptoms.trim() ? b.symptoms.trim() : null;
    let v;
    try { v = await analyzeImages({ images, crop: b.crop, variety, region: b.region,
        track: b.track, plantAge: b.plantAge, symptoms }); }
    catch (e) { v = { status: 'vision_error', category: 'unknown', categoryAr: 'غير معروف',
      confidence: null, confidenceLabel: null, visibleSigns: [], differential: [],
      needsMoreInfo: true, requestedInfo: ['أعد المحاولة لاحقاً'],
      nextSteps: `تعذر التحليل البصري: ${e.message} — راجع مهندساً عند الانتشار السريع.` }; }
    const allBytes = Buffer.concat(images.map(i => i.buf).filter(Boolean));
    const signsText = Array.isArray(v.visibleSigns) ? v.visibleSigns.join('؛ ') : (v.visibleSigns || '');
    const note = JSON.stringify({ variety, symptoms,
      imageRoles: images.map(i => i.role), differential: v.differential || [],
      requestedInfo: v.requestedInfo || [], confidenceLabel: v.confidenceLabel || null,
      gate: 'لا تُسمّى أي مادة مكافحة دون تسجيل أردني موثق وفترة أمان؛ المادة الفعالة المرجعية وفترة أمانها الموثقة فقط وملصق المنتج الأردني الحاكم' });
    const r = db.prepare(`INSERT INTO diagnoses(user_id,crop_id,region_key,track,plant_age,image_sha256,
      image_bytes,status,category,confidence,visible_signs,next_steps,note,created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(u?.id || null, b.crop || null, b.region || null,
      b.track || null, b.plantAge || null,
      allBytes.length ? createHash('sha256').update(allBytes).digest('hex') : null,
      allBytes.length, v.status, v.category || 'unknown', v.confidence ?? null,
      signsText || 'لا علامات مقروءة آلياً بعد', v.nextSteps, note, now());
    send(res, 201, { id: Number(r.lastInsertRowid), status: v.status,
      category: v.category || 'unknown', categoryAr: v.categoryAr || 'غير معروف',
      confidence: v.confidence ?? null, confidenceLabel: v.confidenceLabel || null,
      confidenceCapped: v.confidenceCapped || null,
      visibleSigns: v.visibleSigns || [], differential: v.differential || [],
      needsMoreInfo: !!v.needsMoreInfo, requestedInfo: v.requestedInfo || [],
      imageQuality: v.imageQuality || null, variety, symptoms,
      nextSteps: v.nextSteps, visionConnected: visionConfigured(),
      pesticide: 'لا مادة مسماة — بوابة التسجيل الموثق، وملصق المنتج الأردني هو الحاكم' }); },
  'GET /diagnoses': (req, res) => { const u = authUser(req);
    if (!u) return send(res, 401, { error: 'غير مسجل الدخول' });
    send(res, 200, { diagnoses: db.prepare('SELECT * FROM diagnoses WHERE user_id=? ORDER BY id DESC').all(u.id) }); },
  'GET /weather': async (req, res, q) => { const region = q.get('region') || 'amman';
    if (!REGION_COORDS[region]) return send(res, 400, { error: 'منطقة غير أردنية — النطاق الأردن فقط' });
    const cached = db.prepare('SELECT * FROM weather_cache WHERE region_key=?').get(region);
    if (cached && Date.now() - new Date(cached.fetched_at) < 3600e3)
      return send(res, 200, { ...JSON.parse(cached.payload_json), cached: true });
    try { const w = await fetchWeather(region);
      db.prepare('INSERT OR REPLACE INTO weather_cache VALUES (?,?,?)').run(region, JSON.stringify(w), w.fetchedAt);
      send(res, 200, w);
    } catch (e) { cached ? send(res, 200, { ...JSON.parse(cached.payload_json), cached: true, stale: true })
                         : send(res, 502, { error: `تعذر جلب الطقس الحي: ${e.message}` }); } },
  'GET /notification-settings': (req, res) => { const u = authUser(req);
    if (!u) return send(res, 401, { error: 'غير مسجل الدخول' });
    send(res, 200, { settings: db.prepare('SELECT * FROM notification_settings WHERE user_id=?').get(u.id)
      || { region_key: 'amman', frost: 1, heat: 1, wind: 1, market_items_json: '[]' } }); },
  'POST /notification-settings': async (req, res) => { const u = authUser(req);
    if (!u) return send(res, 401, { error: 'غير مسجل الدخول' });
    const b = await body(req);
    if (b.region && !REGION_COORDS[b.region]) return send(res, 400, { error: 'منطقة غير أردنية' });
    db.prepare('INSERT OR REPLACE INTO notification_settings VALUES (?,?,?,?,?,?)').run(u.id,
      b.region || 'amman', b.frost ? 1 : 0, b.heat ? 1 : 0, b.wind ? 1 : 0,
      JSON.stringify(Array.isArray(b.marketItems) ? b.marketItems : []));
    send(res, 200, { ok: true, note: 'إشعارات داخل التطبيق فقط حتى حسابات المطور والدفع الفعلي' }); },
  'POST /notifications/refresh': async (req, res) => { const u = authUser(req);
    if (!u) return send(res, 401, { error: 'غير مسجل الدخول' });
    const st = db.prepare('SELECT * FROM notification_settings WHERE user_id=?').get(u.id)
      || { region_key: 'amman', frost: 1, heat: 1, wind: 1, market_items_json: '[]' };
    let made = 0; const ins = db.prepare('INSERT INTO notifications(user_id,kind,title,body,created_at) VALUES (?,?,?,?,?)');
    try { const w = await fetchWeather(st.region_key);
      for (const a of w.alerts) if (st[a.kind]) { ins.run(u.id, a.kind, a.title, a.body, now()); made++; }
    } catch { /* الطقس غير متاح: لا تنبيه مخترع */ }
    const items = JSON.parse(st.market_items_json || '[]');
    if (items.length) { const b = db.prepare('SELECT * FROM market_bulletins ORDER BY bulletin_date DESC LIMIT 1').get();
      if (b) for (const i of db.prepare('SELECT * FROM market_items WHERE bulletin_id=?').all(b.id))
        if (items.includes(i.item) && i.prev_min != null && i.min_piasters !== i.prev_min) {
          ins.run(u.id, 'market', `تغيّر سعر ${i.item}`,
            `نشرة ${b.bulletin_date}: ${i.min_piasters}–${i.max_piasters} قرش/كغ (سابقاً أدنى ${i.prev_min})`, now()); made++; } }
    send(res, 200, { created: made }); },
  'GET /orchards': (req, res) => { const u = authUser(req);
    if (!u) return send(res, 401, { error: 'غير مسجل الدخول' });
    send(res, 200, { orchards: db.prepare('SELECT * FROM orchards WHERE user_id=? ORDER BY id DESC').all(u.id) }); },
  'POST /orchards': async (req, res) => { const u = authUser(req);
    if (!u) return send(res, 401, { error: 'غير مسجل الدخول' });
    const b = await body(req); if (!b.name) return send(res, 400, { error: 'اسم البستان مطلوب' });
    const r = db.prepare(`INSERT INTO orchards(user_id,name,crop_id,region_key,area_dunum,variety,
      planting_date,soil,irrigation_system,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)`)
      .run(u.id, b.name, b.crop || null, b.region || null, b.areaDunum || null, b.variety || null,
        b.plantingDate || null, b.soil || null, b.irrigationSystem || null, now());
    send(res, 201, { id: Number(r.lastInsertRowid) }); },
  'POST /orchard-records': async (req, res) => { const u = authUser(req);
    if (!u) return send(res, 401, { error: 'غير مسجل الدخول' });
    const b = await body(req);
    const o = db.prepare('SELECT * FROM orchards WHERE id=? AND user_id=?').get(b.orchardId, u.id);
    if (!o) return send(res, 404, { error: 'بستان غير موجود' });
    const r = db.prepare('INSERT INTO orchard_records(orchard_id,kind,details,done_at,created_at) VALUES (?,?,?,?,?)')
      .run(b.orchardId, b.kind || 'note', b.details || '', b.doneAt || null, now());
    send(res, 201, { id: Number(r.lastInsertRowid) }); },
  'GET /community': (req, res) => send(res, 200, { posts: db.prepare(
    'SELECT * FROM community_posts ORDER BY id DESC LIMIT 100').all(),
    note: 'يُملأ بمحتوى حقيقي عند الإطلاق كما قرر المالك' }),
  'POST /community': async (req, res) => { const u = authUser(req);
    if (!u) return send(res, 401, { error: 'سجل الدخول للنشر' });
    const b = await body(req); if (!b.title || !b.body) return send(res, 400, { error: 'عنوان ونص مطلوبان' });
    const r = db.prepare('INSERT INTO community_posts(user_id,kind,title,body,created_at) VALUES (?,?,?,?,?)')
      .run(u.id, b.kind || 'experience', b.title, b.body, now());
    send(res, 201, { id: Number(r.lastInsertRowid) }); },
  'GET /ads': (req, res) => send(res, 200, { ads: db.prepare('SELECT * FROM ads ORDER BY id DESC LIMIT 100').all(),
    note: 'إعلانات حرة للمزارعين والشركات؛ تُملأ عند الإطلاق' }),
  'POST /ads': async (req, res) => { const u = authUser(req);
    if (!u) return send(res, 401, { error: 'سجل الدخول للنشر' });
    const b = await body(req); if (!b.title || !b.body) return send(res, 400, { error: 'عنوان ونص مطلوبان' });
    const r = db.prepare('INSERT INTO ads(user_id,kind,title,body,price_jd,created_at) VALUES (?,?,?,?,?,?)')
      .run(u.id, b.kind || 'product', b.title, b.body, b.priceJd || null, now());
    send(res, 201, { id: Number(r.lastInsertRowid) }); },
  'GET /ask-engineer': (req, res) => { const u = authUser(req);
    if (!u) return send(res, 401, { error: 'غير مسجل الدخول' });
    send(res, 200, { questions: db.prepare('SELECT * FROM ask_engineer WHERE user_id=? ORDER BY id DESC').all(u.id),
      note: 'يجيب المهندس المالك؛ لا إجابة آلية مخترعة' }); },
  'POST /ask-engineer': async (req, res) => { const u = authUser(req);
    if (!u) return send(res, 401, { error: 'سجل الدخول للسؤال' });
    const b = await body(req); if (!b.question) return send(res, 400, { error: 'السؤال مطلوب' });
    const r = db.prepare('INSERT INTO ask_engineer(user_id,question,crop_id,region_key,created_at) VALUES (?,?,?,?,?)')
      .run(u.id, b.question, b.crop || null, b.region || null, now());
    send(res, 201, { id: Number(r.lastInsertRowid), status: 'open' }); },
  'GET /library': (req, res) => send(res, 200, { items: db.prepare('SELECT * FROM library_items').all(),
    note: 'المكتبة فارغة موسومة حتى محتوى موثق المصدر — لا محتوى مخترع' }),
  // فوائد الشركات كما تُعرض في التطبيق — وعود بقدر المبني فعلاً فقط.
  'GET /companies/benefits': (req, res) => send(res, 200, { benefits: [
    'صفحة شركة داخل «مستدام» تصل للمزارع وقت الحاجة: عند برنامج المحصول والتشخيص والمكافحة، لا إعلاناً عابراً.',
    'منتجات موثقة بالملصق الأردني الحالي ورقم التسجيل وفترة الأمان تبني ثقة المزارع وتقلل أسئلة ما قبل الشراء.',
    'طلبات شراء وعروض أسعار من داخل التطبيق تصل مجهزة إلى بريد الشركة أو واتساب مسؤولها، باسم العميل وهاتفه ومنطقته.',
    'تحديث الأسعار والتوفر عبر مسؤول تواصل واحد، فلا سعر قديم يحرج الشركة أمام العميل.',
    'إدراج أساسي مجاني بمرحلة الإطلاق مقابل بيانات موثقة (بروشور وملصق وجهين وأسعار) — لا رسوم إدراج الآن.'],
    limits: ['لا دفع إلكتروني مربوط بعد: الشركة تؤكد التوفر والسعر والتوصيل والدفع بقنواتها (عند الاستلام/تحويل).',
      'لا منتج مبيد يُعرض للشراء كتوصية قبل قيد تسجيل أردني موثق من ملصق حالي.',
      'الإدراج والمنتجات بمراجعة المهندس المالك وتوقيعه، لا نشر تلقائي.'] }),
  // طلب شراء/عرض سعر: يُحفظ ويُجهَّز نصه ورابط قناته؛ الإرسال الفعلي بيد
  // العميل (يفتح بريده/واتسابه) حتى ربط إرسال خادمي موثق — لا ادعاء إرسال.
  'POST /orders': async (req, res) => { const u = authUser(req); const b = await body(req);
    const e = db.prepare('SELECT * FROM directory_entities WHERE id=?').get(b.entityId || 0);
    if (!e) return send(res, 404, { error: 'جهة غير موجودة في الدليل' });
    if (!b.customerName?.trim() || !b.customerPhone?.trim())
      return send(res, 400, { error: 'اسم العميل ورقم هاتفه مطلوبان حتى ترد الشركة' });
    const rawItems = Array.isArray(b.items) ? b.items.slice(0, 20) : [];
    if (!rawItems.length) return send(res, 400, { error: 'أضف منتجاً واحداً على الأقل' });
    const items = [];
    for (const it of rawItems) {
      const qty = Number(it.quantity) > 0 ? Number(it.quantity) : 1;
      if (it.productId) {
        const p = db.prepare('SELECT * FROM company_products WHERE id=? AND entity_id=?').get(it.productId, e.id);
        if (!p) return send(res, 404, { error: 'منتج غير موجود لدى هذه الجهة' });
        const blocked = productGate(p);
        if (blocked.length) return send(res, 403, { error: 'منتج محجوب من الشراء', blockedReasons: blocked });
        items.push({ productId: p.id, name: p.name, unit: p.unit, priceJd: p.price_jd, quantity: qty });
      } else if (it.name?.trim()) {
        // طلب عرض سعر باسم حر: سؤال للشركة لا توصية مكافحة، ويُوسم كذلك.
        items.push({ name: it.name.trim(), quantity: qty, quoteOnly: true });
      } else return send(res, 400, { error: 'كل بند يحتاج منتجاً موثقاً أو اسماً لطلب عرض سعر' }); }
    const kind = items.every(i => i.productId) ? 'purchase' : 'quote';
    const ch = companyChannel(e);
    const channel = ch.whatsapp ? 'whatsapp' : ch.email ? 'email' : 'awaiting_channel';
    const lines = [`طلب ${kind === 'purchase' ? 'شراء' : 'عرض سعر'} من تطبيق «مستدام» إلى ${e.name}:`,
      ...items.map(i => `- ${i.name} × ${i.quantity}${i.unit ? ' ' + i.unit : ''}` +
        (i.priceJd != null ? ` (السعر الموثق ${i.priceJd} دينار)` : ' (أرجو السعر والتوفر)')),
      `الاسم: ${b.customerName.trim()}`, `الهاتف: ${b.customerPhone.trim()}`,
      b.region ? `المنطقة: ${b.region}` : null, b.address ? `العنوان: ${b.address}` : null,
      b.note ? `ملاحظة: ${b.note}` : null,
      'أرجو تأكيد التوفر والسعر النهائي والتوصيل وطريقة الدفع.'].filter(Boolean);
    const messageText = lines.join('\n');
    const status = channel === 'awaiting_channel' ? 'awaiting_channel' : 'prepared';
    const r = db.prepare(`INSERT INTO purchase_orders(user_id,entity_id,kind,items_json,customer_name,
      customer_phone,region,address,note,channel,status,message_text,created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(u?.id || null, e.id, kind, JSON.stringify(items),
      b.customerName.trim(), b.customerPhone.trim(), b.region || null, b.address || null,
      b.note || null, channel, status, messageText, now());
    send(res, 201, { id: Number(r.lastInsertRowid), kind, status, channel,
      entity: e.name, items, messageText,
      sendLinks: { whatsapp: ch.whatsapp ? `${ch.whatsapp}?text=${encodeURIComponent(messageText)}` : null,
        email: ch.email ? `mailto:${ch.email}?subject=${encodeURIComponent('طلب من تطبيق مستدام')}&body=${encodeURIComponent(messageText)}` : null },
      note: channel === 'awaiting_channel'
        ? 'الطلب محفوظ بانتظار قناة تواصل الشركة — لم يُرسل، ولا بريد/واتساب منشور موثق لها بعد.'
        : 'الطلب محفوظ ومجهز؛ افتح رابط واتساب/البريد لإرساله بنفسك — لم يُرسل تلقائياً بعد.',
      payment: 'لا دفع إلكتروني مربوط بعد: الشركة تؤكد التوفر والسعر والتوصيل والدفع بقنواتها (عند الاستلام/تحويل).' }); },
  'GET /orders': (req, res) => { const u = authUser(req);
    if (!u) return send(res, 401, { error: 'غير مسجل الدخول' });
    send(res, 200, { orders: db.prepare(`SELECT o.*, e.name entity_name FROM purchase_orders o
      JOIN directory_entities e ON e.id=o.entity_id WHERE o.user_id=? ORDER BY o.id DESC`).all(u.id) }); },
  'POST /company-listing-requests': async (req, res) => { const b = await body(req);
    if (!b.companyName?.trim()) return send(res, 400, { error: 'اسم الشركة مطلوب' });
    if (!b.email?.includes('@') && !b.phone?.trim() && !b.whatsapp?.trim())
      return send(res, 400, { error: 'قناة تواصل واحدة على الأقل: بريد أو هاتف أو واتساب' });
    const r = db.prepare(`INSERT INTO company_listing_requests(company_name,activity,region,email,
      phone,whatsapp,contact_person,note,created_at) VALUES (?,?,?,?,?,?,?,?,?)`)
      .run(b.companyName.trim(), b.activity || null, b.region || null, b.email || null,
        b.phone || null, b.whatsapp || null, b.contactPerson || null, b.note || null, now());
    send(res, 201, { id: Number(r.lastInsertRowid), status: 'pending_owner_review',
      note: 'طلبك محفوظ بانتظار مراجعة المهندس المالك وتوقيعه — لا إدراج تلقائي، وسنتواصل لطلب البروشورات والملصقات الموثقة.' }); },
};

createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, {});
  const url = new URL(req.url, 'http://localhost');
  const regionMatch = url.pathname.match(/^\/regions\/([\w-]+)\/climate$/);
  if (req.method === 'GET' && regionMatch) {
    const r = db.prepare('SELECT * FROM regions WHERE key=?').get(regionMatch[1]);
    return r ? send(res, 200, r) : send(res, 404, { error: 'منطقة غير أردنية أو غير موجودة — النطاق الأردن فقط' });
  }
  const dirMatch = url.pathname.match(/^\/directory\/(\d+)$/);
  if (req.method === 'GET' && dirMatch) {
    const e = db.prepare('SELECT * FROM directory_entities WHERE id=?').get(Number(dirMatch[1]));
    if (!e) return send(res, 404, { error: 'جهة غير موجودة في الدليل' });
    const products = db.prepare('SELECT * FROM company_products WHERE entity_id=? ORDER BY id').all(e.id)
      .map(publicProduct);
    return send(res, 200, { entity: e, products,
      productsNote: products.some(p => p.purchasable) ? null
        : 'لا منتجات موثقة بعد — تُضاف من بروشورات الشركة وملصقاتها الحالية وأسعارها الموثقة المصدر، والمبيد بقيد تسجيل أردني موثق.',
      channel: companyChannel(e),
      confirmation: e.verified ? 'مؤكدة من المالك' : 'بيانات منشورة، غير مؤكدة مباشرة من المالك بعد',
      payment: 'لا دفع إلكتروني مربوط بعد: الشركة تؤكد التوفر والسعر والتوصيل والدفع بقنواتها (عند الاستلام/تحويل).' });
  }
  const fn = routes[`${req.method} ${url.pathname}`];
  if (!fn) return send(res, 404, { error: 'مسار غير موجود' });
  try { await fn(req, res, url.searchParams); }
  catch (e) { send(res, 500, { error: String(e) }); }
}).listen(PORT, () => console.log(`مستدام server: http://localhost:${PORT}`));
