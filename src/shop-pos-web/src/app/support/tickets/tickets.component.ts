import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Screen, Named, text } from '../../shared/screen';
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
  imports: [ReactiveFormsModule, UploadsComponent],
  templateUrl: './tickets.component.html',
  styleUrl: './tickets.component.scss',
})
export class TicketsComponent extends Screen {
  platform = inject(ActivatedRoute).snapshot.data['platform'] === true;
  http = inject(HttpClient);
  path = this.platform ? 'platform/tickets' : 'support/tickets';
  rows = signal<Ticket[]>([]);
  detail = signal<Ticket | null>(null);
  help = signal<Help | null>(null);
  ticket = new FormGroup({ subject: text(), description: text() });
  body = text();
  attachment = '';
  constructor() {
    super();
    void this.run(async () => {
      this.help.set(await this.send('GET', 'help'));
      if (this.platform || this.session.allows('support.create')) await this.load();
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
    this.rows.set(await this.list(this.path));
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
      const blob = await firstValueFrom(this.http.get(API_BASE + path, { responseType: 'blob', withCredentials: true }));
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'attachment';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    });
  }
}
