import { ActivatedRoute, Router } from '@angular/router';
import { viewChild } from '@angular/core';
import { GridComponent } from '../../shared/grid/grid.component';
import { Column, Criterion } from '../../shared/grid-view';
import { DrawerComponent } from '../../shared/drawer/drawer.component';
import { LookupComponent } from '../../shared/lookup/lookup.component';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Screen, text } from '../../shared/screen';
interface Page {
  id: string;
  parent?: { titleAr: string; titleEn: string };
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
  imports: [ReactiveFormsModule, GridComponent, DrawerComponent, LookupComponent],
  templateUrl: './pages.component.html',
  styleUrl: './pages.component.scss',
})
export class PagesComponent extends Screen {
  grid = viewChild.required<GridComponent<Page>>(GridComponent);
  current = signal<ReturnType<PagesComponent['row']> | null>(null);
  fields: Criterion[] = [
    { key: 'q', ar: 'العنوان أو المسار', en: 'Title or route' },
    { key: 'parentId', ar: 'الصفحة الرئيسية', en: 'Parent', path: 'pages' },
  ];
  columns: Column<Page>[] = [
    { ar: 'العنوان', en: 'Title', value: (p) => this.t(p.titleAr, p.titleEn) },
    { ar: 'المسار', en: 'Route', value: (p) => p.route },
    {
      ar: 'الصفحة الرئيسية',
      en: 'Parent',
      value: (p) => (p.parent ? this.t(p.parent.titleAr, p.parent.titleEn) : '—'),
    },
  ];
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
  route = inject(ActivatedRoute);
  router = inject(Router);
  direct = this.route.snapshot.paramMap.get('id');
  constructor() {
    super();
    if (this.direct) this.open({ id: this.direct });
  }
  hasChanges() {
    return this.current()?.fields.dirty ?? false;
  }
  open(page: { id: string }) {
    return this.run(async () => {
      const record = await this.send<Page>('GET', 'pages/' + page.id);
      this.current.set(this.row(record));
      if (this.direct)
        this.session.memory.detail.set({ ...record, children: [], route: this.router.url });
    });
  }
  close() {
    if (this.direct) {
      void this.router.navigateByUrl('/pages', { replaceUrl: true });
      return;
    }
    if (!this.current()?.fields.dirty || confirm(this.t('تجاهل التغييرات؟', 'Discard changes?')))
      this.current.set(null);
  }
  save() {
    const row = this.current();
    if (!row || row.fields.invalid) return;
    return this.run(async () => {
      await this.send('PUT', 'pages/' + row.page.id, { ...row.page, ...row.fields.getRawValue() });
      this.current.set(null);
      await this.session.load();
      if (this.direct) await this.router.navigateByUrl('/pages', { replaceUrl: true });
      else this.grid().refresh();
      this.notice.set(this.t('تم الحفظ', 'Saved'));
    });
  }
}
