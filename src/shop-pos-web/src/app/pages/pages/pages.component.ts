import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Screen, Named, text } from '../../shared/screen';
interface Page {
  id: string;
  route: string;
  titleAr: string;
  titleEn: string;
  parentId: string | null;
  requiredPermissionId: string | null;
  sortOrder: number;
  isActive: boolean;
  icon: string | null;
}
@Component({
  imports: [ReactiveFormsModule],
  templateUrl: './pages.component.html',
  styleUrl: './pages.component.scss',
})
export class PagesComponent extends Screen {
  form = new FormGroup({});
  permissions = signal<Named[]>([]);
  rows = signal<ReturnType<PagesComponent['row']>[]>([]);
  row(page: Page) {
    return {
      page,
      fields: new FormGroup({
        titleAr: text(page.titleAr),
        titleEn: text(page.titleEn),
        parentId: new FormControl(page.parentId),
        requiredPermissionId: new FormControl(page.requiredPermissionId),
        sortOrder: new FormControl(page.sortOrder),
        isActive: new FormControl(page.isActive),
      }),
    };
  }
  constructor() {
    super();
    void this.run(async () => {
      this.rows.set((await this.list<Page>('pages')).map((p) => this.row(p)));
      if (this.session.allows('roles.view')) this.permissions.set(await this.list('permissions'));
    });
  }
  save() {
    return this.run(async () => {
      const pages = this.rows().map((x) => ({ ...x.page, ...x.fields.getRawValue() }));
      await this.send('PUT', 'pages', { pages });
      await this.session.load();
      this.notice.set(this.t('تم الحفظ', 'Saved'));
    });
  }
}
