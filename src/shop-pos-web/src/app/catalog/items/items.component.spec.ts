import { NavigationEnd } from '@angular/router';
import { filter, firstValueFrom } from 'rxjs';
import { TestBed } from '@angular/core/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideRouter, Router } from '@angular/router';
import { Location } from '@angular/common';
import { provideTranslateService } from '@ngx-translate/core';
import { vi } from 'vitest';
import { of } from 'rxjs';
import { routes } from '../../app.routes';
import { ItemsComponent } from './items.component';
import { ItemEditorComponent } from '../item-editor/item-editor.component';
import { CATALOG, itemQuery } from '../item-read';
import { Session } from '../../auth/session.service';
import { GridReturn } from '../../shared/grid-return';
import { Api } from '../../shared/api';
import { LanguageService } from '../../i18n/language.service';

async function setup(variant = true) {
  const sku = {
    id: 'sku-21',
    variant,
    code: 'A21',
    barcode: '00021',
    nameAr: null,
    nameEn: 'Blue',
    category: {},
    unit: {},
    salePrice: '1.50',
    currency: 'EGP',
    isActive: true,
  };
  let total = 21;
  const read = vi.fn((q: ReturnType<typeof itemQuery>) =>
    of({
      items: q.page === 2 && total === 20 ? [] : [sku],
      page: q.page,
      pageSize: q.pageSize,
      total,
    }),
  );
  const update = vi.fn(() => {
    total = 20;
    return of(void 0);
  });
  const memory = new GridReturn();
  const session = {
    profile: () => ({ tenantId: 'shop' }),
    generation: () => 1,
    memory,
    denied: () => false,
    allows: () => true,
    restore: async () => true,
    menu: () => [{ route: '/items', children: [] }],
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter(routes),
      provideTranslateService(),
      { provide: Session, useValue: session },
      {
        provide: LanguageService,
        useValue: { locale: 'en-GB', label: (_: string, en: string) => en, number: String },
      },
      {
        provide: Api,
        useValue: { request: () => of({ items: [], page: 1, total: 0, pageSize: 20 }) },
      },
      {
        provide: CATALOG,
        useValue: {
          read,
          update,
          properties: [],
          categoriesPath: 'categories',
          detail: () => of(sku),
        },
      },
    ],
  });
  const harness = await RouterTestingHarness.create();
  TestBed.inject(Router).setUpLocationChangeListener();
  const list = await harness.navigateByUrl('/items', ItemsComponent);
  list.grid().update({ page: 2, filters: { q: 'Blue', isActive: 'true' } });
  harness.detectChanges();
  list.grid().select(list.grid().result()!.items[0]);
  await harness.fixture.whenStable();
  harness.detectChanges();
  expect(TestBed.inject(Router).url).toBe(variant ? '/items/sku-21' : '/items');
  return { harness, read, update, list };
}
for (const action of ['parent', 'back', 'save']) {
  it('returns to filtered items using ' + action, async () => {
    const { harness, read, update } = await setup();
    if (action === 'parent') harness.routeNativeElement!.querySelector('a')!.click();
    else if (action === 'back') {
      const done = firstValueFrom(
        TestBed.inject(Router).events.pipe(filter((e) => e instanceof NavigationEnd)),
      );
      TestBed.inject(Location).back();
      await done;
    } else {
      const editor = harness.routeDebugElement!.componentInstance as ItemEditorComponent;
      editor.editor()!.form.patchValue({ isActive: false });
      editor.editor()!.save();
    }
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(TestBed.inject(Router).url).toBe('/items');
    expect(read).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: action === 'save' ? 1 : 2, text: 'Blue', active: true }),
    );
    if (action === 'save') expect(update).toHaveBeenCalledTimes(1);
  });
}
it('keeps a dirty simple item in its drawer on cancel, then refreshes after save', async () => {
  const { list, harness, read, update } = await setup(false);
  expect(harness.routeNativeElement!.querySelector('dialog')).toBeTruthy();
  const editor = list.editor()!;
  editor.form.patchValue({ isActive: false });
  const ask = vi.spyOn(window, 'confirm').mockReturnValue(false);
  try {
    list.close();
    expect(ask).toHaveBeenCalledOnce();
    expect(list.item()?.id).toBe('sku-21');
    expect(update).not.toHaveBeenCalled();
    editor.save();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(list.item()).toBeNull();
    expect(update).toHaveBeenCalledWith('sku-21', { isActive: false });
    expect(read).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, text: 'Blue', active: true }),
    );
  } finally {
    ask.mockRestore();
  }
});
