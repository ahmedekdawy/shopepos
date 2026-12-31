import { GridReturn } from './grid-return';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { of, throwError } from 'rxjs';
import { Session } from '../auth/session.service';
import { Api } from './api';
import { UsersComponent } from '../users/users/users.component';
import { canLeave } from './record-editor';
it('keeps unsaved values on cancelled exits and never blocks revoked access', () => {
  expect(canLeave(true, true, () => false)).toBe(false);
  expect(canLeave(true, true, () => true)).toBe(true);
  expect(canLeave(false, true, () => false)).toBe(true);
  expect(canLeave(true, false, () => false)).toBe(true);
});

for (const manage of [false, true])
  it(
    manage
      ? 'retains entered values after a failed save'
      : 'does not offer a write action in read-only details',
    async () => {
      const request = (method: string, path: string) =>
        method === 'PATCH'
          ? throwError(() => new Error('offline'))
          : of(
              path === 'users/u'
                ? {
                    user: { id: 'u', userName: 'alex', fullName: 'Alex', isActive: true },
                    roleIds: [],
                    roles: [],
                  }
                : { items: [], total: 0 },
            );
      TestBed.configureTestingModule({
        providers: [
          provideRouter([]),
          provideTranslateService(),
          { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => 'u' } } } },
          {
            provide: Session,
            useValue: {
              profile: () => ({ language: 'en' }),
              allows: () => manage,
              memory: new GridReturn(),
            },
          },
          { provide: Api, useValue: { request } },
        ],
      });
      const fixture = TestBed.createComponent(UsersComponent);
      await fixture.whenStable();
      fixture.detectChanges();
      const editor = fixture.componentInstance;
      const dialog = fixture.nativeElement.querySelector('dialog');
      expect(dialog.open).toBe(true);
      if (manage) {
        editor.form.controls.fullName.setValue('Edited');
        await editor.save();
        expect(editor.form.controls.fullName.value).toBe('Edited');
        expect(editor.editing()).toBe(true);
        expect(editor.notice()).toBeTruthy();
      } else expect(dialog.querySelector('form')).toBeNull();
    },
  );
