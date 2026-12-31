import { GridComponent } from '../../shared/grid/grid.component';
import { Column, Criterion } from '../../shared/grid-view';

import { Component } from '@angular/core';
import { Screen } from '../../shared/screen';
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
  imports: [GridComponent, JsonPipe],
  templateUrl: './audit.component.html',
  styleUrl: './audit.component.scss',
})
export class AuditComponent extends Screen {
  fields: Criterion[] = [
    { key: 'action', ar: 'الإجراء المطابق', en: 'Exact action' },
    { key: 'from', ar: 'من', en: 'From', date: true },
    { key: 'to', ar: 'حتى', en: 'Until', date: true },
    { key: 'actor', ar: 'معرف المستخدم', en: 'Actor ID', advanced: true },
  ];
  columns: Column<Event>[] = [
    {
      ar: 'الوقت',
      en: 'Time',
      value: (r) => new Date(r.createdAt).toLocaleString(this.t('ar-EG', 'en-GB')),
    },
    { ar: 'المستخدم', en: 'Actor', value: (r) => r.actorId },
    { ar: 'الإجراء', en: 'Action', value: (r) => r.action },
  ];
}
