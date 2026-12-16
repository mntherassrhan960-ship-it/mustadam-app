// قواعد «مستدام» غير القابلة للتنازل — تُفرض في الكود لا في النصوص فقط.
export const UNITS = { irrigation: 'لتر', fertilizer: 'كغ', area: 'دونم' } as const;
export const GREENHOUSE = { lengthM: 45, widthM: 9 } as const; // البيت البلاستيكي القياسي

export type ApprovalState = 'draft' | 'in_review' | 'needs_revision' | 'approved' | 'suspended' | 'expired';
export interface ProgramApproval { state: ApprovalState; signedByEngineer?: string; signedAt?: string; }

/** لا برنامج «معتمد» دون توقيع المهندس المالك. */
export function isApproved(a: ProgramApproval): boolean {
  return a.state === 'approved' && !!a.signedByEngineer && !!a.signedAt;
}
export function approvalLabel(a: ProgramApproval): string {
  return isApproved(a) ? `معتمد بتوقيع ${a.signedByEngineer}` : 'إرشادي غير معتمد';
}

export interface PesticideRegistration {
  product: string; crop: string; pest: string; track: 'organic' | 'traditional';
  registrationNumber?: string; labelDoseText?: string; phiDays?: number; reiHours?: number;
  modeOfActionGroup?: string; validUntil?: string; verified: boolean;
}
/** بوابة المكافحة: لا مادة كتوصية مؤكدة دون تسجيل أردني موثق وفترة أمان. */
export function gateBlockReasons(r: PesticideRegistration, today = new Date()): string[] {
  const reasons: string[] = [];
  if (!r.verified) reasons.push('غير متحقق من التسجيل المحلي');
  if (!r.registrationNumber) reasons.push('رقم التسجيل الأردني مفقود');
  if (!r.labelDoseText) reasons.push('نص جرعة الملصق مفقود');
  if (r.phiDays === undefined) reasons.push('فترة الأمان قبل القطف (PHI) غير موثقة');
  if (r.reiHours === undefined) reasons.push('فترة إعادة الدخول (REI) غير موثقة');
  if (!r.modeOfActionGroup) reasons.push('مجموعة آلية التأثير غير موثقة');
  if (!r.validUntil || new Date(r.validUntil) < today) reasons.push('صلاحية التسجيل منتهية أو غير موثقة');
  return reasons;
}
export const canRecommend = (r: PesticideRegistration) => gateBlockReasons(r).length === 0;

/** لا أرقام دقيقة دون بيانات: النتيجة نطاق مشروط أو تحذير نقص بيانات. */
export interface ConditionalRange { min: number; max: number; unit: string; missingData: string[]; }
export function formatRange(r: ConditionalRange): string {
  const base = `${r.min}–${r.max} ${r.unit}`;
  return r.missingData.length ? `${base} (نطاق مشروط — بيانات ناقصة: ${r.missingData.join('، ')})` : base;
}
