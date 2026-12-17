import React, { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Badge, Btn, Card, Empty, Field, Loading } from './common';
import { api, COMPANY_BENEFITS, COMPANY_LIMITS } from '../services/api';
import { colors, font, radius } from '../theme/colors';

// صفحة شركة: بيانات منشورة وحالة تأكيدها، منتجات موثقة فقط، وطلب شراء/عرض
// سعر يُحفظ على الخادم ويُجهَّز لبريد/واتساب الشركة. لا دفع إلكتروني مربوط
// بعد ولا زر دفع شكلي: الشركة تؤكد التوفر والسعر والتوصيل والدفع بقنواتها.
const GRP: Record<string, string> = { company: 'شركة', donor: 'جهة مانحة', government: 'جهة حكومية' };

export function CompanyBenefits({ onList }: { onList?: () => void }) {
  return (
    <Card title="للشركات: شو بتستفيد؟">
      {COMPANY_BENEFITS.map((b, i) => <Text key={i} style={s.body}>• {b}</Text>)}
      {COMPANY_LIMITS.map((b, i) => <Text key={`l${i}`} style={s.muted}>— {b}</Text>)}
      {!!onList && <Btn label="اطلب إدراج شركتك" onPress={onList} variant="soft" />}
    </Card>
  );
}

export function ListingForm() {
  const [f, setF] = useState({ companyName: '', activity: '', region: '', email: '',
    phone: '', whatsapp: '', contactPerson: '', note: '' });
  const [result, setResult] = useState<any>(null);
  const set = (k: string) => (v: string) => setF({ ...f, [k]: v });
  return (
    <Card title="اطلب إدراج شركتك">
      <Text style={s.muted}>الإدراج الأساسي مجاني بمرحلة الإطلاق مقابل بيانات موثقة.
        الطلب بانتظار مراجعة المهندس المالك وتوقيعه — لا إدراج تلقائي.</Text>
      <Field label="اسم الشركة *" value={f.companyName} onChange={set('companyName')} />
      <Field label="النشاط (أسمدة/مبيدات/بذور/ري…)" value={f.activity} onChange={set('activity')} />
      <Field label="المنطقة/المدينة" value={f.region} onChange={set('region')} />
      <Field label="البريد الإلكتروني" value={f.email} onChange={set('email')} />
      <Field label="الهاتف" value={f.phone} onChange={set('phone')} numeric />
      <Field label="واتساب مسؤول التواصل" value={f.whatsapp} onChange={set('whatsapp')} numeric />
      <Field label="اسم مسؤول التواصل" value={f.contactPerson} onChange={set('contactPerson')} />
      <Field label="ملاحظة (منتجاتكم وبروشوراتكم)" value={f.note} onChange={set('note')} />
      <Btn label="أرسل طلب الإدراج للمراجعة" onPress={async () => {
        const r = await api.listingRequest(f);
        setResult(r.ok ? r.data : { note: r.message }); }} />
      {!!result && <Text style={s.result}>{result.note || result.error ||
        'حُفظ طلبك بانتظار مراجعة المهندس المالك.'}</Text>}
    </Card>
  );
}

export default function CompanyScreen({ entityId, back }: { entityId: number; back: () => void }) {
  const [data, setData] = useState<any>(null);
  const [qty, setQty] = useState<Record<number, string>>({});
  const [quote, setQuote] = useState({ name: '', quantity: '1' });
  const [buyer, setBuyer] = useState({ customerName: '', customerPhone: '', region: '', address: '', note: '' });
  const [result, setResult] = useState<any>(null);
  useEffect(() => { setData(null); api.company(entityId).then(r => r.ok && setData(r.data)); }, [entityId]);
  if (!data) return <Loading />;
  const e = data.entity;
  if (!e) return <Empty title="جهة غير موجودة" body="ارجع للدليل واختر جهة أخرى." />;
  const products: any[] = data.products || [];
  const purchasable = products.filter(p => p.purchasable);
  const submit = async () => {
    const items: any[] = purchasable
      .filter(p => Number(qty[p.id]) > 0)
      .map(p => ({ productId: p.id, quantity: Number(qty[p.id]) }));
    if (quote.name.trim()) items.push({ name: quote.name.trim(), quantity: Number(quote.quantity) || 1 });
    if (!items.length) { setResult({ error: 'أضف كمية لمنتج موثق أو اكتب اسم منتج لطلب عرض سعر.' }); return; }
    const r = await api.order({ entityId: e.id, items, ...buyer });
    setResult(r.ok ? r.data : { error: r.message });
  };
  const open = (url?: string | null) => { if (url) Linking.openURL(url).catch(() => {}); };
  return (
    <>
      <Pressable onPress={back} hitSlop={10} style={s.backBtn}><Text style={s.backText}>› الدليل</Text></Pressable>
      <Card>
        <Text style={s.name}>{e.name}</Text>
        <View style={s.badges}>
          <Badge label={GRP[e.grp] || e.grp} />
          <Badge label={data.confirmation} tone={e.verified ? 'soft' : 'warn'} />
        </View>
        {!!e.category && <Text style={s.body}>النشاط: {e.category}</Text>}
        {!!e.products && <Text style={s.body}>{e.products}</Text>}
        {!!e.city && <Text style={s.body}>المدينة: {e.city}{e.address ? ` — ${e.address}` : ''}</Text>}
        {!!e.phone && <Text style={s.body}>الهاتف: {e.phone}</Text>}
        {!!e.email && <Text style={s.body}>البريد: {e.email}</Text>}
        {!!e.website && <Text style={s.body}>الموقع: {e.website}</Text>}
        {!!e.source && <Text style={s.muted}>مصدر البيانات: {e.source}</Text>}
        <View style={s.actions}>
          {!!e.phone && <Btn label="اتصال" variant="soft" onPress={() => open(`tel:${String(e.phone).replace(/\s/g, '')}`)} />}
          {!!data.channel?.whatsapp && <Btn label="واتساب" variant="soft" onPress={() => open(data.channel.whatsapp)} />}
          {!!e.email && <Btn label="بريد" variant="soft" onPress={() => open(`mailto:${e.email}`)} />}
        </View>
      </Card>
      <Card title="منتجات موثقة للشراء">
        {purchasable.length ? purchasable.map(p => (
          <View key={p.id} style={s.productRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.productName}>{p.name}</Text>
              <Text style={s.muted}>{p.priceJd} دينار{p.unit ? ` / ${p.unit}` : ''} — مصدر السعر: {p.priceSource}</Text>
            </View>
            <View style={{ width: 92 }}>
              <Field label="الكمية" numeric value={qty[p.id] || ''}
                onChange={v => setQty({ ...qty, [p.id]: v })} placeholder="0" />
            </View>
          </View>))
          : <Empty title="لا منتجات موثقة بعد" body={data.productsNote} />}
        {products.filter(p => !p.purchasable).map(p => (
          <Text key={p.id} style={s.muted}>محجوب: {p.name} — {p.blockedReasons?.join('؛ ')}</Text>))}
      </Card>
      <Card title="اطلب من الشركة">
        <Text style={s.muted}>اطلب عرض سعر لأي منتج، أو اشترِ منتجاً موثقاً أعلاه.
          {data.payment}</Text>
        <Field label="اسم منتج لطلب عرض سعر (إن لم يكن موثقاً أعلاه)" value={quote.name}
          onChange={v => setQuote({ ...quote, name: v })} />
        <Field label="كمية عرض السعر" numeric value={quote.quantity}
          onChange={v => setQuote({ ...quote, quantity: v })} />
        <Field label="اسمك *" value={buyer.customerName}
          onChange={v => setBuyer({ ...buyer, customerName: v })} />
        <Field label="رقم هاتفك *" numeric value={buyer.customerPhone}
          onChange={v => setBuyer({ ...buyer, customerPhone: v })} />
        <Field label="المنطقة" value={buyer.region}
          onChange={v => setBuyer({ ...buyer, region: v })} />
        <Field label="العنوان (للتوصيل إن توفر)" value={buyer.address}
          onChange={v => setBuyer({ ...buyer, address: v })} />
        <Field label="ملاحظة" value={buyer.note}
          onChange={v => setBuyer({ ...buyer, note: v })} />
        <Btn label="جهّز الطلب واحفظه" onPress={submit} />
        {!!result && (
          <>
            <Text style={s.result}>{result.error || result.note}</Text>
            {!!result.payment && <Text style={s.muted}>{result.payment}</Text>}
            {!!result.sendLinks?.whatsapp &&
              <Btn label="أرسله بواتسابك إلى الشركة" variant="soft" onPress={() => open(result.sendLinks.whatsapp)} />}
            {!!result.sendLinks?.email &&
              <Btn label="أرسله ببريدك إلى الشركة" variant="ghost" onPress={() => open(result.sendLinks.email)} />}
          </>)}
      </Card>
      <CompanyBenefits />
    </>
  );
}
const s = StyleSheet.create({
  backBtn: { alignSelf: 'flex-end', backgroundColor: colors.card, borderColor: colors.border,
    borderWidth: 1, borderRadius: radius.pill, paddingVertical: 7, paddingHorizontal: 14 },
  backText: { color: colors.greenDark, fontWeight: '800', fontSize: 14, fontFamily: font.semibold },
  name: { fontSize: 21, fontWeight: '800', color: colors.greenDark, textAlign: 'right', fontFamily: font.semibold },
  badges: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 6 },
  body: { fontSize: 15, fontFamily: font.semibold, lineHeight: 24, color: colors.muted, textAlign: 'right' },
  muted: { fontSize: 12.5, fontFamily: font.semibold, color: colors.muted, textAlign: 'right', lineHeight: 19 },
  result: { fontSize: 14.5, fontFamily: font.semibold, lineHeight: 22, color: colors.greenDark, textAlign: 'right' },
  actions: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 },
  productRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10, paddingVertical: 8,
    borderBottomWidth: 1, borderBottomColor: colors.border },
  productName: { fontSize: 15.5, fontFamily: font.semibold, fontWeight: '700', color: colors.ink, textAlign: 'right' },
});
