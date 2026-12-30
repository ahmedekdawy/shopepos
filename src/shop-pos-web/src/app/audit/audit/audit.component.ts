import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Screen, Named, text } from '../../shared/screen';
import { JsonPipe } from '@angular/common';
interface Event {
  id: string;
  actorId: string;
  action: string;
  createdAt: string;
  oldValues: unknown;
  newValues: unknown;
}
@Component({
  imports: [ReactiveFormsModule, JsonPipe],
  templateUrl: './audit.component.html',
  styleUrl: './audit.component.scss',
})
export class AuditComponent extends Screen {
  filters = new FormGroup({ action: text(), actor: text(), from: text(), to: text() });
  events = signal<Event[]>([]);
  page = signal(1);
  total = signal(0);
  constructor() {
    super();
    void this.search();
  }
  search(page = 1) {
    return this.run(async () => {
      const params = new URLSearchParams({ page: String(page), pageSize: '20' });
      for (const [key, val] of Object.entries(this.filters.getRawValue()))
        if (val) params.set(key, ['from', 'to'].includes(key) ? new Date(val).toISOString() : val);
      this.events.set([]);
      const data = await this.send<{ items: Event[]; total: number }>('GET', 'audit?' + params);
      this.page.set(page);
      this.total.set(data.total);
      this.events.set(data.items);
    });
  }
}
