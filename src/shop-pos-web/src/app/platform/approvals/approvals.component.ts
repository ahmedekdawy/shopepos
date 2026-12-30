import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { Screen, Named, text } from '../../shared/screen';
import { ActivatedRoute } from '@angular/router';
// Store types still need platform approval; tenants activate by email.
// The platform admin can permanently delete a tenant and all its data,
// confirmed by typing the tenant slug.
type Row = Named & { status: string; slug?: string };
@Component({
  imports: [ReactiveFormsModule],
  templateUrl: './approvals.component.html',
  styleUrl: './approvals.component.scss',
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
