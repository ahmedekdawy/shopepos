import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { Session } from '../../auth/session.service';
import { Api } from '../../shared/api';
import { CATALOG, itemQuery } from '../item-read';
import { ItemFormComponent } from './item-form.component';

function setup() {
  const update = vi.fn(() => of(void 0));
  const grants = new Set(['items.view', 'items.manage']);
  const session = { generation: vi.fn(() => 1), allows: (key: string) => grants.has(key) };
  const source = { update };
  TestBed.configureTestingModule({
    providers: [
      provideTranslateService(),
      { provide: Api, useValue: {} },
      { provide: Session, useValue: session },
      { provide: CATALOG, useValue: source },
    ],
  });
  const f = TestBed.createComponent(ItemFormComponent);
  f.componentRef.setInput('row', {
    id: 'sku2',
    nameAr: null,
    nameEn: 'Large',
    variant: true,
    code: 'L',
    barcode: '0012',
    salePrice: '7.20',
    currency: 'EGP',
    category: {},
    unit: {},
    isActive: true,
  });
  f.detectChanges();
  return { f, editor: f.componentInstance, session, update, grants, source };
}
it('preserves SKU identity and excludes price without permission even with a changed control', () => {
  const { editor, update, f } = setup();
  expect(f.nativeElement.querySelector('[formControlName=salePrice]')).toBeNull();
  editor.form.patchValue({ nameEn: 'Blue', salePrice: '0' });
  editor.save();
  expect(update).toHaveBeenCalledWith('sku2', { nameEn: 'Blue' });
});
it('retains a rejected price edit and emits success only on retry', async () => {
  const { editor, update, grants } = setup();
  grants.add('items.price.change');
  const saved = vi.fn();
  editor.saved.subscribe(saved);
  editor.form.patchValue({ salePrice: '8.15' });
  update.mockReturnValueOnce(throwError(() => ({ error: { title: 'Conflict' } })));
  editor.save();
  await Promise.resolve();
  await Promise.resolve();
  expect(editor.notice()).toBe('Conflict');
  expect(editor.hasChanges()).toBe(true);
  expect(saved).not.toHaveBeenCalled();
  editor.save();
  await Promise.resolve();
  expect(update).toHaveBeenLastCalledWith('sku2', { salePrice: '8.15' });
  expect(saved).toHaveBeenCalledTimes(1);
});
it('blocks stale workspaces, missing commands and revoked management grants', () => {
  const { editor, session, update, grants, source } = setup();
  editor.form.patchValue({ isActive: false });
  grants.delete('items.manage');
  editor.save();
  grants.add('items.manage');
  session.generation.mockReturnValue(2);
  editor.save();
  session.generation.mockReturnValue(1);
  Reflect.deleteProperty(source, 'update');
  editor.save();
  expect(update).not.toHaveBeenCalled();
  expect(editor.editable()).toBe(false);
});
it('maps template IDs, locale, status and category without exposing unrelated filters', () => {
  expect(
    itemQuery(
      {
        page: 2,
        size: 20,
        desc: true,
        sort: 'name',
        filters: {
          q: ' blue ',
          categoryId: 'c',
          isActive: 'false',
          'property.size': 'm',
          unknown: 'ignored',
        },
      },
      'en-GB',
    ),
  ).toEqual({
    page: 2,
    pageSize: 20,
    descending: true,
    locale: 'en-GB',
    categoryId: 'c',
    active: false,
    text: 'blue',
    properties: { size: 'm' },
  });
});
