import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { Session } from '../../auth/session.service';
import { Api } from '../../shared/api';
import { ActivationComponent } from './activation.component';

async function setup(token: string | null, ok: boolean) {
  const request = vi.fn().mockReturnValue(ok ? of({ status: 'active' }) : throwError(() => ({})));
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideTranslateService(),
      { provide: Session, useValue: {} },
      { provide: Api, useValue: { request } },
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { queryParamMap: new Map(token ? [['token', token]] : []) } },
      },
    ],
  });
  const fixture = TestBed.createComponent(ActivationComponent);
  await fixture.whenStable();
  return { fixture, request, root: fixture.nativeElement as HTMLElement };
}

it('activates with the token from the link', async () => {
  const { request, root } = await setup('abc123', true);
  expect(request).toHaveBeenCalledWith('POST', 'registrations/activate', { token: 'abc123' });
  expect(root.textContent).toContain('Your shop is active');
});

it('shows resend guidance for a bad or missing token', async () => {
  const bad = await setup('abc123', false);
  expect(bad.root.textContent).toContain('invalid, expired, or already used');
  TestBed.resetTestingModule();
  const missing = await setup(null, true);
  expect(missing.request).not.toHaveBeenCalled();
  expect(missing.root.textContent).toContain('invalid, expired, or already used');
});
