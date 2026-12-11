// Phase 0 sample data. All entities and activities are fictional.
export type Lang = 'en' | 'ar'
export type Bi = { en: string; ar: string }
export type Claim = 'A' | 'R' | 'N'
export type Role = 'R' | 'A' | 'C' | 'I'
export type Claims = Record<string, Record<string, Claim>>

export const entities: { id: string; name: Bi; short: Bi; color: string }[] = [
  { id: 'mda', name: { en: 'Ministry of Digital Affairs', ar: 'وزارة الشؤون الرقمية' }, short: { en: 'Ministry', ar: 'الوزارة' }, color: '#00338D' },
  { id: 'pmo', name: { en: 'Programme Management Office', ar: 'مكتب إدارة البرنامج' }, short: { en: 'PMO', ar: 'مكتب البرنامج' }, color: '#1E49E2' },
  { id: 'nda', name: { en: 'National Data Authority', ar: 'الهيئة الوطنية للبيانات' }, short: { en: 'Data Authority', ar: 'هيئة البيانات' }, color: '#7213EA' },
  { id: 'fin', name: { en: 'Finance Department', ar: 'الإدارة المالية' }, short: { en: 'Finance', ar: 'المالية' }, color: '#0A7CB5' },
  { id: 'ssc', name: { en: 'Shared Services Centre', ar: 'مركز الخدمات المشتركة' }, short: { en: 'Shared Services', ar: 'الخدمات المشتركة' }, color: '#C4157A' },
]

export const phases: { id: string; name: Bi }[] = [
  { id: 'plan', name: { en: 'Plan', ar: 'التخطيط' } },
  { id: 'deliver', name: { en: 'Deliver', ar: 'التنفيذ' } },
  { id: 'operate', name: { en: 'Operate', ar: 'التشغيل' } },
]

export const activities: { id: string; phase: string; title: Bi }[] = [
  { id: 'a1', phase: 'plan', title: { en: 'Approve programme charter', ar: 'اعتماد ميثاق البرنامج' } },
  { id: 'a2', phase: 'plan', title: { en: 'Define service priorities', ar: 'تحديد أولويات الخدمات' } },
  { id: 'a3', phase: 'plan', title: { en: 'Approve annual budget', ar: 'اعتماد الميزانية السنوية' } },
  { id: 'a4', phase: 'plan', title: { en: 'Set data sharing standards', ar: 'وضع معايير مشاركة البيانات' } },
  { id: 'a5', phase: 'plan', title: { en: 'Maintain the integrated plan', ar: 'إدارة الخطة المتكاملة' } },
  { id: 'a6', phase: 'deliver', title: { en: 'Procure technology vendors', ar: 'التعاقد مع موردي التقنية' } },
  { id: 'a7', phase: 'deliver', title: { en: 'Approve solution designs', ar: 'اعتماد تصاميم الحلول' } },
  { id: 'a8', phase: 'deliver', title: { en: 'Manage delivery risks', ar: 'إدارة مخاطر التنفيذ' } },
  { id: 'a9', phase: 'deliver', title: { en: 'Classify and protect data', ar: 'تصنيف البيانات وحمايتها' } },
  { id: 'a10', phase: 'deliver', title: { en: 'Report progress to leadership', ar: 'رفع تقارير التقدم للقيادة' } },
  { id: 'a11', phase: 'operate', title: { en: 'Run the service desk', ar: 'تشغيل مكتب الخدمة' } },
  { id: 'a12', phase: 'operate', title: { en: 'Monitor service performance', ar: 'مراقبة أداء الخدمات' } },
  { id: 'a13', phase: 'operate', title: { en: 'Manage vendor contracts', ar: 'إدارة عقود الموردين' } },
  { id: 'a14', phase: 'operate', title: { en: 'Handle data incidents', ar: 'معالجة حوادث البيانات' } },
]

// Each entity's owned activities. Anything not listed was placed in "Not ours".
const owned: Record<string, Record<string, Claim>> = {
  mda: { a1: 'A', a2: 'A', a3: 'A', a4: 'A', a7: 'A', a10: 'A' },
  pmo: { a1: 'R', a2: 'R', a5: 'A', a7: 'A', a10: 'R', a12: 'A' },
  nda: { a4: 'A', a7: 'R', a9: 'A', a14: 'R' },
  fin: { a3: 'R', a6: 'A', a13: 'A' },
  ssc: { a6: 'A', a11: 'A', a12: 'R', a13: 'R', a14: 'R' },
}

export function fullClaims(entityId: string): Record<string, Claim> {
  const out: Record<string, Claim> = {}
  for (const a of activities) out[a.id] = owned[entityId]?.[a.id] ?? 'N'
  return out
}

// The demo starts with four entities done and Shared Services still to place its cards.
export function initialClaims(): Claims {
  const c: Claims = {}
  for (const e of entities) c[e.id] = e.id === 'ssc' ? {} : fullClaims(e.id)
  return c
}

// Consulted and Informed roles added during the resolution round (sample).
export const resolved: Record<string, Record<string, Role>> = {
  a1: { fin: 'C', nda: 'I' },
  a3: { pmo: 'C' },
  a5: { mda: 'I', fin: 'C' },
  a6: { pmo: 'C', mda: 'I' },
  a9: { ssc: 'C', mda: 'I' },
  a10: { fin: 'I' },
  a11: { pmo: 'I' },
  a12: { mda: 'I' },
}

export type Status = 'agreed' | 'contested' | 'noA' | 'unclaimed'

export function statusOf(activityId: string, claims: Claims): Status {
  let a = 0
  let r = 0
  for (const e of entities) {
    const c = claims[e.id]?.[activityId]
    if (c === 'A') a++
    if (c === 'R') r++
  }
  if (a > 1) return 'contested'
  if (a === 1) return 'agreed'
  return r > 0 ? 'noA' : 'unclaimed'
}

export const sampleProjects: { name: Bi; client: Bi; date: Bi; stage: 'capture' | 'resolved' | 'signed'; progress: number }[] = [
  { name: { en: 'Digital Services Programme', ar: 'برنامج الخدمات الرقمية' }, client: { en: 'Ministry of Digital Affairs', ar: 'وزارة الشؤون الرقمية' }, date: { en: '9 Dec 2026', ar: '٩ ديسمبر ٢٠٢٦' }, stage: 'capture', progress: 45 },
  { name: { en: 'Shared Services Operating Model', ar: 'النموذج التشغيلي للخدمات المشتركة' }, client: { en: 'Shared Services Centre', ar: 'مركز الخدمات المشتركة' }, date: { en: '27 Nov 2026', ar: '٢٧ نوفمبر ٢٠٢٦' }, stage: 'resolved', progress: 75 },
  { name: { en: 'Data Governance Framework', ar: 'إطار حوكمة البيانات' }, client: { en: 'National Data Authority', ar: 'الهيئة الوطنية للبيانات' }, date: { en: '14 Oct 2026', ar: '١٤ أكتوبر ٢٠٢٦' }, stage: 'signed', progress: 100 },
]
