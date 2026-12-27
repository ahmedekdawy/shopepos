import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { Screen, Named, text } from '../shared/screen';
import { ActivatedRoute } from '@angular/router';
// Store types still need platform approval; tenants activate by email, so
// the platform tenants list is read-only.
@Component({
  imports: [ReactiveFormsModule],
  template: ` <section class="card">
    <h2>{{ types ? t('أنواع المحلات', 'Store types') : t('المحلات', 'Shops') }}</h2>
    @if (types) {
      <label>{{ t('الاسم بالعربية', 'Arabic name') }}<input [formControl]="ar" /></label
      ><label>{{ t('الاسم بالإنجليزية', 'English name') }}<input [formControl]="en" /></label>
      <button (click)="create()">{{ t('إضافة', 'Add') }}</button>
    }
    @for (row of rows(); track row.id) {
      <article>
        <h3>{{ label(row) }}</h3>
        @if (types && row.status === 'pending') {
          <button (click)="decide(row.id, true)">{{ t('قبول', 'Approve') }}</button>
          <button (click)="decide(row.id, false)">{{ t('رفض', 'Reject') }}</button>
        } @else {
          {{ statusLabel(row.status) }}
        }
      </article>
    }
    <div role="alert">{{ notice() }}</div>
  </section>`,
})
export class ApprovalsComponent extends Screen {
  types = inject(ActivatedRoute).snapshot.data['types'] === true;
  path = this.types ? 'platform/store-types' : 'platform/tenants';
  rows = signal<(Named & { status: string })[]>([]);
  ar = text();
  en = text();
  constructor() {
    super();
    void this.run(() => this.load());
  }
  statusLabel(status: string) {
    return status === 'active' || status === 'approved'
      ? this.t('مفعّل', 'Active')
      : status === 'pending_email' || status === 'pending'
        ? this.t('في انتظار تفعيل البريد', 'Waiting for email activation')
        : this.t('مرفوض', 'Rejected');
  }
  async load() {
    this.rows.set(await this.list(this.path));
  }
  create() {
    return this.run(async () => {
      await this.send('POST', this.path, { nameAr: this.ar.value, nameEn: this.en.value });
      await this.load();
    });
  }
  decide(id: string, approve: boolean) {
    return this.run(async () => {
      await this.send('PATCH', this.path + '/' + id, {
        status: approve ? 'approved' : 'rejected',
      });
      await this.load();
    });
  }
}
