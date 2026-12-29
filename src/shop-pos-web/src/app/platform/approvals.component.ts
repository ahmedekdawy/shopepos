import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { Screen, Named, text } from '../shared/screen';
import { ActivatedRoute } from '@angular/router';
// Store types still need platform approval; tenants activate by email.
// The platform admin can permanently delete a tenant and all its data,
// confirmed by typing the tenant slug.
type Row = Named & { status: string; slug?: string };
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
          @if (!types) {
            <button (click)="askDelete(row)">{{ t('حذف المحل', 'Delete shop') }}</button>
          }
        }
        @if (deleting()?.id === row.id) {
          <div role="alert">
            <p>
              {{
                t(
                  'تحذير: سيتم حذف المحل وكل بياناته نهائيًا ولا يمكن التراجع. اكتب كود المحل للتأكيد:',
                  'Warning: the shop and all its data will be permanently deleted. This cannot be undone. Type the shop code to confirm:'
                )
              }}
              <strong dir="ltr">{{ row.slug }}</strong>
            </p>
            <label>
              {{ t('كود المحل', 'Shop code') }}
              <input [formControl]="confirmSlug" dir="ltr" autocomplete="off" />
            </label>
            <button
              [disabled]="busy() || confirmSlug.value.trim() !== row.slug"
              (click)="deleteTenant(row)"
            >
              {{ t('حذف نهائي', 'Delete permanently') }}
            </button>
            <button [disabled]="busy()" (click)="deleting.set(null)">
              {{ t('إلغاء', 'Cancel') }}
            </button>
          </div>
        }
      </article>
    }
    <div role="alert">{{ notice() }}</div>
  </section>`,
})
export class ApprovalsComponent extends Screen {
  types = inject(ActivatedRoute).snapshot.data['types'] === true;
  path = this.types ? 'platform/store-types' : 'platform/tenants';
  rows = signal<Row[]>([]);
  deleting = signal<Row | null>(null);
  confirmSlug = text();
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
  askDelete(row: Row) {
    this.confirmSlug.reset();
    this.deleting.set(row);
  }
  deleteTenant(row: Row) {
    return this.run(async () => {
      await this.send('POST', this.path + '/' + row.id + '/delete', {
        confirmSlug: this.confirmSlug.value.trim(),
      });
      this.deleting.set(null);
      this.rows.update((rows) => rows.filter((r) => r.id !== row.id));
      this.notice.set(this.t('تم حذف المحل وكل بياناته', 'Shop and all its data deleted'));
    });
  }
}
