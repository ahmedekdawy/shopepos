import { Component, signal } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Screen, Named, text } from '../../shared/screen';
import { RouterLink } from '@angular/router';
@Component({
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './registration.component.html',
  styleUrl: './registration.component.scss',
})
export class RegistrationComponent extends Screen {
  readonly nonBlank = /\S/;
  types = signal<Named[]>([]);
  form = new FormGroup(
    {
      nameAr: text(),
      nameEn: text(),
      slug: text(),
      mobile: text(),
      storeTypeId: text(),
      typeAr: text(),
      typeEn: text(),
      fullName: text(),
      userName: text(),
      email: text(),
      password: text(),
    },
    {
      validators: [
        (group) =>
          group.value.nameAr?.trim() || group.value.nameEn?.trim() ? null : { shopName: true },
        (group) =>
          group.value.storeTypeId || group.value.typeAr?.trim() || group.value.typeEn?.trim()
            ? null
            : { storeType: true },
      ],
    },
  );
  constructor() {
    super();
    void this.run(async () => this.types.set(await this.list('store-types')));
  }
  showError(field: keyof typeof this.form.controls) {
    const control = this.form.controls[field];
    return control.invalid && (control.touched || control.dirty);
  }

  private names(ar: string, en: string) {
    return { nameAr: ar.trim() || null, nameEn: en.trim() || null };
  }
  register() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    return this.run(async () => {
      const {
        userName,
        fullName,
        email,
        password,
        typeAr,
        typeEn,
        storeTypeId,
        nameAr,
        nameEn,
        ...shop
      } = this.form.getRawValue();
      const r = await this.send<{ status: string; emailSent: boolean }>('POST', 'registrations', {
        ...shop,
        ...this.names(nameAr, nameEn),
        applicant: { userName, fullName: fullName.trim() || null, email: email.trim(), password },
        ...(storeTypeId ? { storeTypeId } : { proposedType: this.names(typeAr, typeEn) }),
      });
      this.form.controls.password.reset();
      this.notice.set(
        r.emailSent
          ? this.t(
              'تم التسجيل. تحقق من بريدك الإلكتروني واضغط رابط التفعيل لتفعيل المحل',
              'Registered. Check your email and open the activation link to activate your shop',
            )
          : this.t(
              'تم التسجيل لكن تعذر إرسال رابط التفعيل. جرّب إعادة الإرسال بالاسم وكلمة المرور',
              'Registered, but the activation email could not be sent. Try resending with your username and password',
            ),
      );
    });
  }
  status() {
    const { userName, password } = this.form.controls;
    if (userName.invalid || password.invalid) {
      userName.markAsTouched();
      password.markAsTouched();
      return;
    }
    return this.run(async () => {
      const { userName, password } = this.form.getRawValue();
      const r = await this.send<{ status: string; rejectionReason: string }>(
        'POST',
        'registrations/status',
        { userName, password },
      );
      this.notice.set(
        r.status === 'active'
          ? this.t('المحل مفعّل، يمكنك تسجيل الدخول', 'Shop is active; you can sign in')
          : r.status === 'pending_email' || r.status === 'pending'
            ? this.t(
                'في انتظار التفعيل: تحقق من بريدك الإلكتروني واضغط رابط التفعيل',
                'Waiting for activation: check your email and open the activation link',
              )
            : this.t('مرفوض', 'Rejected') + ' ' + r.rejectionReason,
      );
    });
  }
  resend() {
    const { userName, password } = this.form.controls;
    if (userName.invalid || password.invalid) {
      userName.markAsTouched();
      password.markAsTouched();
      return;
    }
    return this.run(async () => {
      const { userName, password } = this.form.getRawValue();
      const r = await this.send<{ status: string; emailSent: boolean }>(
        'POST',
        'registrations/resend',
        { userName, password },
      );
      this.notice.set(
        r.status === 'active'
          ? this.t('المحل مفعّل بالفعل، يمكنك تسجيل الدخول', 'Shop is already active; you can sign in')
          : r.emailSent
            ? this.t(
                'أرسلنا رابط تفعيل جديداً إلى بريدك الإلكتروني',
                'We sent a new activation link to your email',
              )
            : this.t(
                'تعذر إرسال رابط التفعيل، حاول مرة أخرى لاحقاً',
                'The activation email could not be sent; try again later',
              ),
      );
    });
  }
}
