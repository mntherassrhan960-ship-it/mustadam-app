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
  check('نقص البيانات موسوم لا مخترع', prog.missingData.length > 0);
  const gate = await (await fetch(B + '/pest-control?crop=olive&pest=peacock-spot')).json();
  check('بوابة المكافحة محجوبة بلا تسجيلات', gate.recommendations.length === 0 && gate.blocked.length > 0);
  const regions = await (await fetch(B + '/regions')).json();
  check('17 منطقة أردنية', regions.regions.length === 17);
  const jerash = await (await fetch(B + '/regions/jerash/climate')).json();
  check('مناخ جرش فارغ موسوم', jerash.status === 'missing' && jerash.rain_mm === null);
} finally { srv.kill(); }
console.log(fails ? `${fails} فشل` : 'كل اختبارات الخادم ناجحة');
process.exit(fails ? 1 : 0);
