import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Screen } from '../shared/screen';

@Component({
  imports: [RouterLink],
  template: ` <section class="card">
    <h2>{{ t('تفعيل المحل', 'Activate your shop') }}</h2>
    @switch (state()) {
      @case ('working') {
        <div role="status">{{ t('جارٍ التفعيل...', 'Activating...') }}</div>
      }
      @case ('done') {
        <div role="status">
          {{
            t(
              'تم تفعيل محلك بنجاح. يمكنك تسجيل الدخول الآن',
              'Your shop is active. You can sign in now'
            )
          }}
        </div>
        <a routerLink="/login">{{ t('تسجيل الدخول', 'Sign in') }}</a>
      }
      @default {
        <div role="alert">
          {{
            t(
              'رابط التفعيل غير صحيح أو منتهٍ أو مستخدم من قبل. اطلب رابطاً جديداً من صفحة التسجيل بالاسم وكلمة المرور',
              'This activation link is invalid, expired, or already used. Request a new link from the registration page with your username and password'
            )
          }}
        </div>
        <a routerLink="/register">{{ t('إعادة إرسال رابط التفعيل', 'Resend activation link') }}</a>
      }
    }
  </section>`,
})
export class ActivationComponent extends Screen {
  state = signal<'working' | 'done' | 'error'>('working');
  constructor() {
    super();
    const token = inject(ActivatedRoute).snapshot.queryParamMap.get('token');
    if (!token) {
      this.state.set('error');
      return;
    }
    void this.run(async () => {
      try {
        await this.send('POST', 'registrations/activate', { token });
        this.state.set('done');
      } catch {
        this.state.set('error');
      }
    });
  }
}
