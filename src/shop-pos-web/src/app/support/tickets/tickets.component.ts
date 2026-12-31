import { viewChild } from '@angular/core';
import { GridComponent } from '../../shared/grid/grid.component';
import { Column, Criterion, statusFilter } from '../../shared/grid-view';
import { DrawerComponent } from '../../shared/drawer/drawer.component';
import { Component, inject, signal } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Screen, text } from '../../shared/screen';
import { API_BASE } from '../../shared/api';
import { ActivatedRoute } from '@angular/router';
import { UploadsComponent } from '../../files/uploads/uploads.component';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
interface Ticket {
  id: string;
  subject: string;
  description: string;
  status: string;
  attachmentId?: string;
  replies: { id: string; body: string }[];
}
interface Help {
  help: string;
  phone?: string;
  whatsapp?: string;
  email?: string;
}
@Component({
  imports: [ReactiveFormsModule, UploadsComponent, GridComponent, DrawerComponent],
  templateUrl: './tickets.component.html',
  styleUrl: './tickets.component.scss',
})
export class TicketsComponent extends Screen {
  platform = inject(ActivatedRoute).snapshot.data['platform'] === true;
  http = inject(HttpClient);
  path = this.platform ? 'platform/tickets' : 'support/tickets';
  grid = viewChild.required<GridComponent<Ticket>>(GridComponent);
  creating = signal(false);
  fields: Criterion[] = [
    { key: 'q', ar: 'الموضوع', en: 'Subject' },
    statusFilter('open', 'answered', 'closed'),
  ];
  columns: Column<Ticket>[] = [
    { ar: 'الموضوع', en: 'Subject', value: (r) => r.subject },
    { ar: 'الحالة', en: 'Status', value: (r) => this.status(r.status), badge: true },
  ];
  detail = signal<Ticket | null>(null);
  help = signal<Help | null>(null);
  ticket = new FormGroup({ subject: text(), description: text() });
  body = text();
  attachment = '';
  showHelp = signal(false);
  close() {
    if (
      this.busy() ||
      (this.hasChanges() && !confirm(this.t('تجاهل التغييرات؟', 'Discard changes?')))
    )
      return;
    this.creating.set(false);
    this.detail.set(null);
    this.body.reset();
    this.ticket.reset();
    this.attachment = '';
  }
  hasChanges() {
    return this.ticket.dirty || this.body.dirty || !!this.attachment;
  }
  constructor() {
    super();
    void this.run(async () => {
      this.help.set(await this.send('GET', 'help'));
    });
  }
  status(s: string) {
    return s === 'open'
      ? this.t('مفتوحة', 'Open')
      : s === 'answered'
        ? this.t('تم الرد', 'Answered')
        : this.t('مغلقة', 'Closed');
  }
  async load() {
    this.grid().refresh();
  }
  view(id: string) {
    return this.run(async () => this.detail.set(await this.send('GET', this.path + '/' + id)));
  }
  create() {
    return this.run(async () => {
      await this.send('POST', this.path, {
        ...this.ticket.getRawValue(),
        attachmentId: this.attachment || null,
      });
      this.ticket.reset();
      this.creating.set(false);
      this.attachment = '';
      await this.load();
    });
  }
  answer(id: string, close: boolean) {
    return this.run(async () => {
      await this.send('POST', this.path + '/' + id + (close ? '/close' : '/replies'), {
        body: this.body.value,
      });
      this.body.reset();
      this.detail.set(await this.send('GET', this.path + '/' + id));
      await this.load();
    });
  }
  download(item: Ticket) {
    return this.run(async () => {
      const path = this.platform
        ? this.path + '/' + item.id + '/attachment'
        : 'uploads/' + item.attachmentId + '/content';
      const blob = await firstValueFrom(
        this.http.get(API_BASE + path, { responseType: 'blob', withCredentials: true }),
      );
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'attachment';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    });
  }
}
