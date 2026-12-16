// اختبار ذاتي لقواعد البوابة والاعتماد — يُشغَّل بـ npm run test:core
import { canRecommend, gateBlockReasons, isApproved, approvalLabel, formatRange } from './rules.ts';
const assert = (c: boolean, m: string) => { if (!c) { console.error('FAIL:', m); process.exit(1); } console.log('ok:', m); };
assert(!isApproved({ state: 'approved' }), 'approved without engineer signature is not approved');
assert(isApproved({ state: 'approved', signedByEngineer: 'المنذر السرحان', signedAt: '2026-12-16' }), 'signed approval counts');
assert(approvalLabel({ state: 'in_review' }) === 'إرشادي غير معتمد', 'unapproved label');
const blocked = { product: 'X', crop: 'زيتون', pest: 'سل الزيتون', track: 'traditional' as const, verified: false };
assert(!canRecommend(blocked) && gateBlockReasons(blocked).length >= 5, 'unregistered pesticide blocked with reasons');
const ok = { ...blocked, verified: true, registrationNumber: 'JO-TEST', labelDoseText: 'حسب الملصق', phiDays: 14, reiHours: 24, modeOfActionGroup: 'FRAC M01', validUntil: '2099-01-01' };
assert(canRecommend(ok), 'fully documented registration passes gate');
assert(formatRange({ min: 10, max: 15, unit: 'كغ/دونم', missingData: ['تحليل تربة'] }).includes('نطاق مشروط'), 'conditional range warning');
console.log('ALL CORE TESTS PASSED');
