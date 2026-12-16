// خادم «مستدام» — Node بلا تبعيات خارجية. التشغيل: npm run server (منفذ 8787).
import { createServer } from 'node:http';
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { db, getMeta } from './db.mjs';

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
async function body(req) { let s = ''; for await (const c of req) s += c;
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
};

createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, {});
  const url = new URL(req.url, 'http://localhost');
  const regionMatch = url.pathname.match(/^\/regions\/([\w-]+)\/climate$/);
  if (req.method === 'GET' && regionMatch) {
    const r = db.prepare('SELECT * FROM regions WHERE key=?').get(regionMatch[1]);
    return r ? send(res, 200, r) : send(res, 404, { error: 'منطقة غير أردنية أو غير موجودة — النطاق الأردن فقط' });
  }
  const fn = routes[`${req.method} ${url.pathname}`];
  if (!fn) return send(res, 404, { error: 'مسار غير موجود' });
  try { await fn(req, res, url.searchParams); }
  catch (e) { send(res, 500, { error: String(e) }); }
}).listen(PORT, () => console.log(`مستدام server: http://localhost:${PORT}`));
