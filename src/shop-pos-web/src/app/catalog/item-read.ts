import { InjectionToken } from '@angular/core';
import { Named } from '../shared/screen';
import { Observable } from 'rxjs';
import { GridView } from '../shared/grid-view';
import { ResultPage } from '../shared/grid-read';

// The catalog module provides the authorized read and owns prices, variants and writes.
export interface Item extends Named {
  code: string;
  barcode: string;
  category: Named;
  unit: Named;
  salePrice: string;
  currency: string;
  isActive: boolean;
  variant: boolean;
}
export function itemQuery(view: GridView, locale: string = 'ar-EG') {
  const { barcode, q, categoryId, isActive, ...extra } = view.filters;
  return {
    page: view.page,
    pageSize: view.size,
    descending: view.desc,
    ...(barcode ? { barcode } : { text: q?.trim() }),
    categoryId,
    active: isActive ? isActive === 'true' : undefined,
    locale,
    properties: Object.fromEntries(
      Object.entries(extra)
        .filter(([key, value]) => key.startsWith('property.') && key.length > 9 && value)
        .map(([key, value]) => [key.slice(9), value]),
    ),
  };
}
export type ItemChanges = Partial<Pick<Item, 'nameAr' | 'nameEn' | 'isActive' | 'salePrice'>>;
export interface CatalogSource {
  categoriesPath: string;
  properties: { id: string; nameAr: string; nameEn: string; optionsPath: string }[];
  read(query: ReturnType<typeof itemQuery>): Observable<ResultPage<Item>>;
  // Optional until the owning module provides an authorized, audited patch command.
  update?(id: string, changes: ItemChanges): Observable<void>;
  detail(id: string): Observable<Item>;
}
export const CATALOG = new InjectionToken<CatalogSource>('Catalog 002');
