// قاعدة بيانات «مستدام»: SQLite محلياً (node:sqlite المدمج) لأن PostgreSQL غير
// متوفر في بيئة التطوير الحالية. المخطط SQL قياسي بلا خصائص SQLite خاصة قدر
// الإمكان، والترحيل إلى PostgreSQL عند الاستضافة = تغيير طبقة الاتصال هنا فقط
// (DATABASE_URL) مع تحويل AUTOINCREMENT إلى SERIAL. انظر PLAN.md.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const DB_PATH = process.env.MUSTADAM_DB || join(here, 'data', 'mustadam.sqlite');
mkdirSync(dirname(DB_PATH), { recursive: true });
export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;');

db.exec(`
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE NOT NULL,
  name TEXT, password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'farmer', created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL, expires_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS regions(key TEXT PRIMARY KEY, name_ar TEXT NOT NULL, station TEXT, rain_mm TEXT,
  temp_c TEXT, humidity_pct TEXT, note TEXT, status TEXT NOT NULL, source_name TEXT, source_url TEXT, source_date TEXT);
CREATE TABLE IF NOT EXISTS crops(id TEXT PRIMARY KEY, kind TEXT NOT NULL, name_ar TEXT NOT NULL,
  rank INTEGER NOT NULL, tier TEXT NOT NULL);
-- جداول مرجعية: قيمها غير متاحة عبر الأفعال القرائية المنشورة بعد، فتبقى فارغة
-- موسومة في meta حتى تصدير موثق — لا تُخترع قيم.
CREATE TABLE IF NOT EXISTS nutrient_needs(id INTEGER PRIMARY KEY AUTOINCREMENT, crop_id TEXT REFERENCES crops(id),
  nutrient TEXT, min_value REAL, max_value REAL, unit TEXT, basis TEXT, reference TEXT, review_status TEXT);
CREATE TABLE IF NOT EXISTS growth_stages(id INTEGER PRIMARY KEY AUTOINCREMENT, crop_id TEXT REFERENCES crops(id),
  name_ar TEXT, share_pct REAL, reference TEXT);
CREATE TABLE IF NOT EXISTS organic_fertilizers(type_key TEXT PRIMARY KEY, name_ar TEXT NOT NULL,
  has_composition INTEGER NOT NULL DEFAULT 0, composition_json TEXT, source TEXT);
CREATE TABLE IF NOT EXISTS pests(id INTEGER PRIMARY KEY AUTOINCREMENT, name_ar TEXT, scientific_name TEXT,
  hosts_json TEXT, source TEXT);
CREATE TABLE IF NOT EXISTS active_ingredients(id INTEGER PRIMARY KEY AUTOINCREMENT, name_ar TEXT, inn TEXT,
  kind TEXT, moa_system TEXT, moa_group TEXT, source TEXT);
-- بوابة المكافحة: فارغة محجوبة حتى ملصقات أردنية موثقة من الشركات.
CREATE TABLE IF NOT EXISTS pesticide_registrations(id INTEGER PRIMARY KEY AUTOINCREMENT, product TEXT,
  crop_id TEXT, pest TEXT, track TEXT, registration_number TEXT, label_dose_text TEXT, phi_days INTEGER,
  rei_hours INTEGER, moa_group TEXT, valid_until TEXT, verified INTEGER NOT NULL DEFAULT 0, source TEXT);
-- الاعتماد بست حالات؛ لا «approved» بلا توقيع المهندس المالك (يُفرض أيضاً في API).
CREATE TABLE IF NOT EXISTS program_approvals(id INTEGER PRIMARY KEY AUTOINCREMENT, crop_id TEXT NOT NULL,
  region_key TEXT NOT NULL, track TEXT NOT NULL, environment TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'draft' CHECK(state IN ('draft','in_review','needs_revision','approved','suspended','expired')),
  signed_by TEXT, signed_at TEXT, version INTEGER NOT NULL DEFAULT 1, note TEXT,
  UNIQUE(crop_id, region_key, track, environment));
CREATE TABLE IF NOT EXISTS directory_entities(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL,
  grp TEXT NOT NULL CHECK(grp IN ('company','donor','government')), category TEXT, city TEXT, phone TEXT,
  email TEXT, website TEXT, address TEXT, products TEXT, source TEXT, verified INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS market_bulletins(id INTEGER PRIMARY KEY AUTOINCREMENT, bulletin_date TEXT NOT NULL,
  market TEXT, source TEXT, source_url TEXT, prev_date TEXT, UNIQUE(bulletin_date, market));
CREATE TABLE IF NOT EXISTS market_items(id INTEGER PRIMARY KEY AUTOINCREMENT,
  bulletin_id INTEGER NOT NULL REFERENCES market_bulletins(id), item TEXT NOT NULL,
  min_piasters INTEGER, common_piasters INTEGER, max_piasters INTEGER, prev_min INTEGER, prev_max INTEGER);
CREATE TABLE IF NOT EXISTS notifications(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER REFERENCES users(id),
  kind TEXT, title TEXT, body TEXT, created_at TEXT NOT NULL, read_at TEXT);
CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY, value_json TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS farm_profiles(user_id INTEGER PRIMARY KEY REFERENCES users(id), profile_json TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS recommendations(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER REFERENCES users(id),
  crop_id TEXT, region_key TEXT, track TEXT, environment TEXT, engine_version TEXT, inputs_json TEXT NOT NULL,
  result_json TEXT NOT NULL, label TEXT, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS diagnoses(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER REFERENCES users(id),
  crop_id TEXT, region_key TEXT, track TEXT, plant_age TEXT, image_sha256 TEXT, image_bytes INTEGER,
  status TEXT NOT NULL, category TEXT, confidence REAL, visible_signs TEXT, next_steps TEXT, note TEXT, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS orchards(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id),
  name TEXT NOT NULL, crop_id TEXT, region_key TEXT, area_dunum REAL, variety TEXT, planting_date TEXT,
  soil TEXT, irrigation_system TEXT, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS orchard_records(id INTEGER PRIMARY KEY AUTOINCREMENT, orchard_id INTEGER NOT NULL REFERENCES orchards(id),
  kind TEXT, details TEXT, done_at TEXT, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS notification_settings(user_id INTEGER PRIMARY KEY REFERENCES users(id),
  region_key TEXT NOT NULL DEFAULT 'amman', frost INTEGER NOT NULL DEFAULT 1, heat INTEGER NOT NULL DEFAULT 1,
  wind INTEGER NOT NULL DEFAULT 1, market_items_json TEXT NOT NULL DEFAULT '[]');
CREATE TABLE IF NOT EXISTS weather_cache(region_key TEXT PRIMARY KEY, payload_json TEXT NOT NULL, fetched_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS community_posts(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER REFERENCES users(id),
  kind TEXT NOT NULL DEFAULT 'experience', title TEXT NOT NULL, body TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS ads(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER REFERENCES users(id),
  kind TEXT NOT NULL DEFAULT 'product', title TEXT NOT NULL, body TEXT NOT NULL, price_jd REAL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS ask_engineer(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER REFERENCES users(id),
  question TEXT NOT NULL, crop_id TEXT, region_key TEXT, status TEXT NOT NULL DEFAULT 'open',
  answer TEXT, answered_by TEXT, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS library_items(id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, body TEXT, source TEXT);
-- منتجات الشركات: لا تُعرض للشراء إلا موثقة المصدر؛ والمبيد فوق ذلك يحتاج قيد
-- تسجيل أردنياً موثقاً من ملصق حالي (بوابة المكافحة في server/index.mjs).
-- الجدول يبدأ فارغاً: لا منتجات أو أسعار مخترعة حتى بروشورات/ملصقات الشركات.
CREATE TABLE IF NOT EXISTS company_products(id INTEGER PRIMARY KEY AUTOINCREMENT,
  entity_id INTEGER NOT NULL REFERENCES directory_entities(id), name TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'supply' CHECK(kind IN ('fertilizer','pesticide','supply','seed','equipment','other')),
  unit TEXT, price_jd REAL, price_source TEXT, source_url TEXT, documented INTEGER NOT NULL DEFAULT 0,
  pesticide_registration_id INTEGER REFERENCES pesticide_registrations(id),
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','published','suspended')),
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
-- طلبات شراء/عروض أسعار من داخل التطبيق: تُحفظ وتُجهَّز قناة إرسالها
-- (بريد/واتساب الشركة من بيانات منشورة)؛ لا دفع إلكتروني مربوط بعد، والشركة
-- تؤكد التوفر والسعر والتوصيل والدفع بقنواتها. لا يُدّعى إرسال لم يحدث.
CREATE TABLE IF NOT EXISTS purchase_orders(id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id), entity_id INTEGER NOT NULL REFERENCES directory_entities(id),
  kind TEXT NOT NULL DEFAULT 'quote' CHECK(kind IN ('purchase','quote')),
  items_json TEXT NOT NULL, customer_name TEXT NOT NULL, customer_phone TEXT NOT NULL,
  region TEXT, address TEXT, note TEXT,
  channel TEXT NOT NULL DEFAULT 'awaiting_channel' CHECK(channel IN ('email','whatsapp','awaiting_channel')),
  status TEXT NOT NULL DEFAULT 'prepared' CHECK(status IN ('prepared','awaiting_channel','sent_by_user','confirmed_by_company','cancelled')),
  message_text TEXT, created_at TEXT NOT NULL);
-- طلب إدراج شركة: بانتظار مراجعة المهندس المالك وتوقيعه؛ لا إدراج تلقائي.
CREATE TABLE IF NOT EXISTS company_listing_requests(id INTEGER PRIMARY KEY AUTOINCREMENT,
  company_name TEXT NOT NULL, activity TEXT, region TEXT, email TEXT, phone TEXT, whatsapp TEXT,
  contact_person TEXT, note TEXT,
  status TEXT NOT NULL DEFAULT 'pending_owner_review' CHECK(status IN ('pending_owner_review','approved','rejected')),
  reviewed_by TEXT, reviewed_at TEXT, created_at TEXT NOT NULL);
`);

const seed = (f) => JSON.parse(readFileSync(join(here, 'seed', f), 'utf8'));
function seedAll() {
  const count = (t) => db.prepare(`SELECT COUNT(*) c FROM ${t}`).get().c;
  if (!count('regions')) {
    const ins = db.prepare('INSERT INTO regions VALUES (?,?,?,?,?,?,?,?,?,?,?)');
    for (const r of seed('regions.json'))
      ins.run(r.key, r.nameAr, r.station, r.rainMm, r.tempC, r.humidityPct, r.note, r.status, r.sourceName, r.sourceUrl, r.sourceDate);
  }
  if (!count('crops')) {
    const ins = db.prepare('INSERT INTO crops VALUES (?,?,?,?,?)');
    for (const c of seed('crops.json')) ins.run(c.id, c.kind, c.nameAr, c.rank, c.tier);
  }
  if (!count('directory_entities')) {
    const ins = db.prepare(`INSERT INTO directory_entities(name,grp,category,city,phone,email,website,address,products,source,verified)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`);
    for (const e of seed('directory.json'))
      ins.run(e.name, e.grp, e.category, e.city, e.phone, e.email, e.website, e.address, e.products, e.source, e.verified ? 1 : 0);
  }
  if (!count('market_bulletins')) {
    const m = seed('market.json');
    const b = db.prepare('INSERT INTO market_bulletins(bulletin_date,market,source,source_url,prev_date) VALUES (?,?,?,?,?)')
      .run(m.bulletinDate, m.market, m.source, m.sourceUrl, m.prevDate);
    const ins = db.prepare('INSERT INTO market_items(bulletin_id,item,min_piasters,common_piasters,max_piasters,prev_min,prev_max) VALUES (?,?,?,?,?,?,?)');
    for (const i of m.items) ins.run(Number(b.lastInsertRowid), i.item, i.min, i.common, i.max, i.prevMin, i.prevMax);
  }
  if (!count('nutrient_needs')) {
    const ins = db.prepare('INSERT INTO nutrient_needs(crop_id,nutrient,min_value,max_value,unit,basis,reference,review_status) VALUES (?,?,?,?,?,?,?,?)');
    for (const n of seed('needs.json')) ins.run(n.cropId, n.nutrient, n.min, n.max, n.unit, n.basis, n.reference, n.reviewStatus);
  }
  const meta = seed('meta.json');
  if (!count('organic_fertilizers')) {
    const ins = db.prepare('INSERT INTO organic_fertilizers(type_key,name_ar,has_composition) VALUES (?,?,?)');
    for (const o of meta.referenceSummary.organicTypes) ins.run(o.typeKey, o.nameAr, o.hasComposition ? 1 : 0);
  }
  // أول مرشح اعتماد: زيتون المفرق × بعلي/مروي × عضوي/تقليدي — قيد المراجعة، صفر معتمد.
  if (!count('program_approvals')) {
    const ins = db.prepare(`INSERT INTO program_approvals(crop_id,region_key,track,environment,state,note) VALUES ('olive','mafraq',?,?,'in_review',?)`);
    for (const track of ['organic', 'traditional'])
      for (const env of ['rainfed', 'irrigated'])
        ins.run(track, env, 'أول مرشح للمراجعة والاعتماد بتوقيع المهندس المالك؛ دون تعميم على مناطق أخرى.');
  }
  db.prepare('INSERT OR REPLACE INTO meta(key,value_json) VALUES (?,?)').run('seed', JSON.stringify(meta));
}
seedAll();
export const getMeta = () => JSON.parse(db.prepare("SELECT value_json FROM meta WHERE key='seed'").get().value_json);
