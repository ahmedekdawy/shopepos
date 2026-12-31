import { CatalogSource, itemQuery } from '../catalog/item-read';
import { Observable, switchMap, of } from 'rxjs';
import { Api } from './api';
import { GridView, queryString, correctPage } from './grid-view';
export interface ResultPage<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}
export function readPage<T>(
  api: Api,
  path: string,
  v: GridView,
  retry = true,
  catalog?: CatalogSource | null,
  locale?: string,
): Observable<ResultPage<T>> {
  const response =
    path === 'items' && catalog
      ? (catalog.read(itemQuery(v, locale)) as unknown as Observable<ResultPage<T>>)
      : api.request<ResultPage<T>>('GET', path + '?' + queryString(v));
  return response.pipe(
    switchMap((data) => {
      const page = correctPage(v.page, data.total, v.size);
      if (data.total && page !== v.page) {
        if (!retry) throw Error('Page changed');
        return readPage<T>(api, path, { ...v, page }, false, catalog, locale);
      }
      return of({ ...data, page });
    }),
  );
}
