import { ItemFormComponent } from '../item-form/item-form.component';
import { viewChild, DestroyRef } from '@angular/core';
import { Component, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Router } from '@angular/router';
import { Screen } from '../../shared/screen';
import { Column, Criterion, statusFilter } from '../../shared/grid-view';
import { GridComponent } from '../../shared/grid/grid.component';
import { DrawerComponent } from '../../shared/drawer/drawer.component';
import { CATALOG, Item } from '../item-read';
@Component({
  imports: [GridComponent, DrawerComponent, ItemFormComponent],
  templateUrl: './items.component.html',
  styleUrl: './items.component.scss',
})
export class ItemsComponent extends Screen {
  source = inject(CATALOG);
  router = inject(Router);
  item = signal<Item | null>(null);
  fields: Criterion[] = [
    { key: 'q', ar: 'الاسم أو الكود', en: 'Name or code' },
    { key: 'categoryId', ar: 'الفئة', en: 'Category', path: this.source.categoriesPath },
    { ...statusFilter('true', 'false'), key: 'isActive' },
    ...this.source.properties.map((p) => ({
      key: 'property.' + p.id,
      ar: p.nameAr,
      en: p.nameEn,
      path: p.optionsPath,
      advanced: true,
    })),
  ];
  columns: Column<Item>[] = [
    { ar: 'الصنف', en: 'Item', value: (x) => this.label(x) },
    { ar: 'الكود', en: 'Code', value: (x) => x.code },
    { ar: 'الباركود', en: 'Barcode', value: (x) => x.barcode },
    { ar: 'الفئة', en: 'Category', value: (x) => this.label(x.category) },
    { ar: 'الوحدة', en: 'Unit', value: (x) => this.label(x.unit) },
    { ar: 'السعر', en: 'Price', value: (x) => x.salePrice + ' ' + x.currency },
    {
      ar: 'الحالة',
      en: 'Status',
      value: (x) => (x.isActive ? this.t('نشط', 'Active') : this.t('غير نشط', 'Inactive')),
      badge: true,
    },
  ];
  private destroyed = inject(DestroyRef);
  editor = viewChild(ItemFormComponent);
  hasChanges() {
    return this.editor()?.hasChanges() ?? false;
  }
  grid = viewChild.required<GridComponent<Item>>(GridComponent);
  close(saved = false) {
    if (
      !saved &&
      (this.editor()?.busy() ||
        (this.hasChanges() && !confirm(this.t('تجاهل التغييرات؟', 'Discard changes?'))))
    )
      return;
    this.item.set(null);
    this.session.memory.take('items', this.session.generation());
    if (saved) this.grid().refresh();
  }
  open(row: Item) {
    if (this.busy()) return;
    if (row.variant) {
      void this.router.navigate(['/items', row.id]);
      return;
    }
    const generation = this.session.generation();
    void this.run(async () => {
      const detail = await firstValueFrom(this.source.detail(row.id));
      if (detail.id !== row.id) throw Error('Unexpected item');
      if (!this.destroyed.destroyed && generation === this.session.generation())
        this.item.set(detail);
    });
  }
}
