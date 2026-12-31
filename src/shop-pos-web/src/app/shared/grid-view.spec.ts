import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { Api } from './api';
import { LanguageService } from '../i18n/language.service';
import { Session } from '../auth/session.service';
import { GridComponent } from './grid/grid.component';
import { GridFiltersComponent } from './grid-filters/grid-filters.component';
import { itemQuery } from '../catalog/item-read';
import { ResultPage } from './grid-read';
import { queryString, correctPage } from './grid-view';
it('keeps page and literal search values for a locale refresh', () => {
  const p = new URLSearchParams(
    queryString({
      page: 3,
      size: 20,
      sort: 'name',
      desc: false,
      filters: { q: ' A & B ', status: '' },
    }),
  );
  expect(p.get('q')).toBe('A & B');
  expect(p.has('status')).toBe(false);
  expect(p.get('page')).toBe('3');
  expect(correctPage(3, 40, 20)).toBe(2);
  expect(correctPage(2, 0, 20)).toBe(1);
});

it('uses barcode strings including leading zero and never falls back to a matching code', () => {
  const view = {
    page: 1,
    size: 20,
    sort: 'name',
    desc: false,
    filters: { q: '00123', barcode: '00123' },
  };
  expect(itemQuery(view)).toHaveProperty('barcode', '00123');
  expect(itemQuery(view)).not.toHaveProperty('text');
  expect(itemQuery({ ...view, filters: { q: '00123' } })).toHaveProperty('text', '00123');
});
it('preserves applied filters on dismissal and clears individual or all conditions', () => {
  TestBed.configureTestingModule({
    providers: [{ provide: LanguageService, useValue: { label: (a: string, b: string) => b } }],
  });
  const fixture = TestBed.createComponent(GridFiltersComponent);
  const field = { key: 'q', ar: 'بحث', en: 'Search' };
  fixture.componentRef.setInput('fields', [field]);
  fixture.componentRef.setInput('filters', { q: 'old', status: 'active' });
  fixture.detectChanges();
  const cmp = fixture.componentInstance;
  const emitted: unknown[] = [];
  cmp.apply.subscribe((value) => emitted.push(value));
  cmp.draft.set({ q: 'draft' });
  fixture.detectChanges();
  fixture.nativeElement.querySelector('dialog button').click();
  fixture.detectChanges();
  expect(cmp.draft()).toBeNull();
  expect(emitted).toEqual([]);
  cmp.changeChip(field);
  cmp.submit({});
  expect(emitted).toEqual([{ status: 'active' }, {}]);
});
it('unsubscribes stale results when a new criterion is applied', () => {
  const requests: Subject<ResultPage<{ id: string }>>[] = [];
  TestBed.configureTestingModule({
    providers: [
      {
        provide: Api,
        useValue: {
          request: () => {
            const s = new Subject<ResultPage<{ id: string }>>();
            requests.push(s);
            return s;
          },
        },
      },
      { provide: LanguageService, useValue: { label: () => '' } },
      { provide: Session, useValue: { profile: () => ({}), generation: () => 1 } },
    ],
  });
  const f = TestBed.createComponent(GridComponent);
  for (const [key, value] of Object.entries({
    path: 'users',
    fields: [{ key: 'q' }],
    sort: 'userName',
    columns: [],
  }))
    f.componentRef.setInput(key, value);
  f.detectChanges();
  f.componentInstance.update({ filters: { q: 'new' } });
  f.detectChanges();
  const reply = (id: string) => ({ items: [{ id }], page: 1, pageSize: 20, total: 1 });
  requests.at(-1)!.next(reply('new'));
  requests[0].next(reply('old'));
  expect(f.componentInstance.result()?.items[0].id).toBe('new');
});
