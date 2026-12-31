import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { Session } from '../../auth/session.service';
import { Api } from '../../shared/api';
import { ApprovalsComponent } from './approvals.component';

async function setup() {
  const tenant = {
    id: '11111111-1111-1111-1111-111111111111',
    slug: 'my-shop',
    nameAr: 'محل',
    nameEn: 'My Shop',
    status: 'active',
  };
  let deleted = false;
  const request = vi.fn((method: string, path: string) => {
    if (method === 'POST' && path.endsWith('/delete')) deleted = true;
    return of(
      method === 'GET'
        ? { items: deleted ? [] : [tenant], total: deleted ? 0 : 1, page: 1, pageSize: 20 }
        : undefined,
    );
  });
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideTranslateService(),
      { provide: Session, useValue: { profile: () => ({ language: 'en' }), generation: () => 0 } },
      { provide: Api, useValue: { request } },
      { provide: ActivatedRoute, useValue: { snapshot: { data: {} } } },
    ],
  });
  const fixture = TestBed.createComponent(ApprovalsComponent);
  await fixture.whenStable();
  fixture.detectChanges();
  return { fixture, request, root: fixture.nativeElement as HTMLElement, tenant };
}

function button(root: HTMLElement, text: string) {
  return [...root.querySelectorAll('button')].find((b) => b.textContent?.includes(text))!;
}

it('deletes a tenant only after typing its slug', async () => {
  const { fixture, request, root, tenant } = await setup();
  button(root, 'Open').click();
  fixture.detectChanges();
  button(root, 'Delete shop').click();
  fixture.detectChanges();
  expect(root.textContent).toContain('permanently deleted');
  const confirm = button(root, 'Delete permanently');
  expect(confirm.disabled).toBe(true);
  const input = root.querySelector<HTMLInputElement>('dialog input')!;
  input.value = 'wrong';
  input.dispatchEvent(new Event('input'));
  fixture.detectChanges();
  expect(button(root, 'Delete permanently').disabled).toBe(true);
  input.value = 'my-shop';
  input.dispatchEvent(new Event('input'));
  fixture.detectChanges();
  expect(button(root, 'Delete permanently').disabled).toBe(false);
  button(root, 'Delete permanently').click();
  await fixture.whenStable();
  fixture.detectChanges();
  expect(request).toHaveBeenCalledWith('POST', `platform/tenants/${tenant.id}/delete`, {
    confirmSlug: 'my-shop',
  });
  expect(root.textContent).not.toContain('My Shop');
  expect(root.textContent).toContain('deleted');
});
