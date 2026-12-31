import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { vi } from 'vitest';
import { Home } from './home.component';
import { REPORT_SECTIONS } from './report-sections';
import { Api } from '../../shared/api';
import { Session } from '../../auth/session.service';
import { LanguageService } from '../../i18n/language.service';

it('isolates shop reports, retries one failure, and clears values on access loss', async () => {
  const profile = signal<{ tenantId: string | null }>({ tenantId: null });
  const permitted = signal(false);
  const sales = vi
    .fn()
    .mockRejectedValueOnce(Error())
    .mockResolvedValue({
      label: 'Sales',
      value: 'EGP 23.40',
      points: [{ label: 'Mon', value: 23.4, formatted: 'EGP 23.40' }],
    });
  const stock = vi.fn().mockResolvedValue({ label: 'Low stock', value: '4' });
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideTranslateService(),
      {
        provide: LanguageService,
        useValue: { locale: 'en-GB', label: (_: string, en: string) => en },
      },
      { provide: Api, useValue: {} },
      {
        provide: Session,
        useValue: {
          profile,
          menu: () => [],
          denied: () => false,
          allows: (key: string) => key === 'reports.view' && permitted(),
        },
      },
      {
        provide: REPORT_SECTIONS,
        useValue: [
          { id: 'sales', permission: 'reports.view', read: sales },
          { id: 'stock', permission: 'reports.view', read: stock },
        ],
      },
    ],
  });
  const f = TestBed.createComponent(Home);
  const settle = async () => {
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
  };
  await settle();
  permitted.set(true);
  await settle();
  expect(sales).not.toHaveBeenCalled();
  permitted.set(false);
  profile.set({ tenantId: 'shop' });
  await settle();
  expect(sales).not.toHaveBeenCalled();
  permitted.set(true);
  await settle();
  expect(f.nativeElement.textContent).toContain('Low stock');
  f.nativeElement.querySelector('article button').click();
  await settle();
  expect(sales).toHaveBeenCalledWith('en-GB');
  expect(stock).toHaveBeenCalledTimes(1);
  expect(f.nativeElement.querySelector('details').textContent).toContain('EGP 23.40');
  permitted.set(false);
  await settle();
  expect(f.nativeElement.querySelector('article')).toBeNull();
});
