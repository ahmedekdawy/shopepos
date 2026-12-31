import { viewChild } from '@angular/core';
import { GridComponent } from '../../shared/grid/grid.component';
import { Column, Criterion, statusFilter } from '../../shared/grid-view';
import { DrawerComponent } from '../../shared/drawer/drawer.component';
import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { Screen, Named, text } from '../../shared/screen';
import { ActivatedRoute } from '@angular/router';
// Store types still need platform approval; tenants activate by email.
// The platform admin can permanently delete a tenant and all its data,
// confirmed by typing the tenant slug.
type Row = Named & { status: string; slug?: string };
@Component({
  imports: [ReactiveFormsModule, GridComponent, DrawerComponent],
  templateUrl: './approvals.component.html',
  styleUrl: './approvals.component.scss',
})
export class ApprovalsComponent extends Screen {
  types = inject(ActivatedRoute).snapshot.data['types'] === true;
  path = this.types ? 'platform/store-types' : 'platform/tenants';
  grid = viewChild.required<GridComponent<Row>>(GridComponent);
  selected = signal<Row | null>(null);
  creating = signal(false);
  fields: Criterion[] = [
    { key: 'q', ar: 'بحث بالاسم', en: 'Search by name' },
    this.types
      ? statusFilter('approved', 'pending', 'rejected')
      : statusFilter('active', 'pending_email', 'pending'),
  ];
  columns: Column<Row>[] = [
    { ar: 'الاسم', en: 'Name', value: (r) => this.label(r) },
    ...(this.types ? [] : [{ ar: 'الكود', en: 'Slug', value: (r: Row) => r.slug || '' }]),
    { ar: 'الحالة', en: 'Status', value: (r) => this.statusLabel(r.status), badge: true },
  ];
  deleting = signal<Row | null>(null);
  confirmSlug = text();
  ar = text();
  en = text();
  cancelCreate() {
    if (
      this.busy() ||
      (this.hasChanges() && !confirm(this.t('تجاهل التغييرات؟', 'Discard changes?')))
    )
      return;
    this.creating.set(false);
    this.ar.reset();
    this.en.reset();
  }
  hasChanges() {
    return this.creating() && (this.ar.dirty || this.en.dirty);
  }
  statusLabel(status: string) {
    return status === 'active' || status === 'approved'
      ? this.t('مفعّل', 'Active')
      : status === 'pending'
        ? this.t('قيد المراجعة', 'Pending')
        : status === 'pending_email'
          ? this.t('في انتظار تفعيل البريد', 'Waiting for email activation')
          : this.t('مرفوض', 'Rejected');
  }
  async load() {
    this.selected.set(null);
    this.creating.set(false);
    this.ar.reset();
    this.en.reset();
    this.grid().refresh();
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
      await this.load();
      this.notice.set(this.t('تم حذف المحل وكل بياناته', 'Shop and all its data deleted'));
    });
  }
}
