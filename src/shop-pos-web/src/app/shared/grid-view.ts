export type Filters = Record<string, string>;
export interface GridView {
  page: number;
  size: number;
  sort: string;
  desc: boolean;
  filters: Filters;
}
export const correctPage = (page: number, total: number, size: number) =>
  Math.max(1, Math.min(page, Math.ceil(total / size)));
export function queryString(v: GridView) {
  const p = new URLSearchParams({
    page: String(v.page),
    pageSize: String(v.size),
    sort: v.sort,
    direction: v.desc ? 'desc' : 'asc',
  });
  for (const [key, value] of Object.entries(v.filters))
    if (value?.trim())
      p.set(key, ['from', 'to'].includes(key) ? new Date(value).toISOString() : value.trim());
  return p.toString();
}
export interface Choice {
  id: string;
  nameAr?: string;
  nameEn?: string;
  titleAr?: string;
  titleEn?: string;
  code?: string;
}
export interface Criterion {
  key: string;
  ar: string;
  en: string;
  path?: string;
  options?: string[];
  advanced?: boolean;
  date?: boolean;
}
export interface Column<T> {
  ar: string;
  en: string;
  value: (item: T) => string;
  badge?: boolean;
}
export const statusFilter = (...options: string[]): Criterion => ({
  key: 'status',
  ar: 'الحالة',
  en: 'Status',
  options,
});
export const statusLabels: Record<string, [string, string]> = {
  true: ['نشط', 'Active'],
  false: ['غير نشط', 'Inactive'],
  active: ['نشط', 'Active'],
  pending_email: ['بانتظار التفعيل', 'Awaiting activation'],
  pending: ['قيد المراجعة', 'Pending'],
  approved: ['مقبول', 'Approved'],
  rejected: ['مرفوض', 'Rejected'],
  open: ['مفتوحة', 'Open'],
  answered: ['تم الرد', 'Answered'],
  closed: ['مغلقة', 'Closed'],
};
