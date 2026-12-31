import { InjectionToken } from '@angular/core';
import { Summary } from './dashboard';

// The reporting module supplies authorized, localized figures and shop-day boundaries.
export interface ReportSection {
  id: 'sales' | 'invoices' | 'trend' | 'transactions' | 'stock';
  permission: string;
  read(locale: string): Promise<Summary | undefined>;
}
export const REPORT_SECTIONS = new InjectionToken<readonly ReportSection[]>('Reports 007');
export function heights(points: { label: string; value: number; formatted?: string }[]) {
  const max = Math.max(1, ...points.map((p) => Math.abs(p.value)));
  return points.map((p) => ({ ...p, height: (Math.abs(p.value) / max) * 100 }));
}
