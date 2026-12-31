import { Component, input, output, signal, inject, computed } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { LanguageService } from '../../i18n/language.service';
import { DrawerComponent } from '../drawer/drawer.component';
import { LookupComponent } from '../lookup/lookup.component';
import { Choice, Criterion, Filters, statusLabels } from '../grid-view';
@Component({
  selector: 'shop-grid-filters',
  imports: [DrawerComponent, LookupComponent, NgTemplateOutlet],
  templateUrl: './grid-filters.component.html',
  styleUrl: './grid-filters.component.scss',
})
export class GridFiltersComponent {
  lang = inject(LanguageService);
  fields = input.required<Criterion[]>();
  filters = input.required<Filters>();
  apply = output<Filters>();
  draft = signal<Filters | null>(null);
  invalid = signal(false);
  text = signal<string | null>(null);
  choices = new Map<string, Choice>();
  allowBarcode = input(false);
  barcode = signal(false);
  ngOnInit() {
    this.barcode.set(!!this.filters()['barcode']);
  }
  visible = computed<Criterion[]>(() =>
    this.barcode()
      ? [{ key: 'barcode', ar: 'الباركود', en: 'Barcode' }, ...this.fields().slice(1)]
      : this.fields(),
  );
  searchFields = computed(() =>
    this.allowBarcode()
      ? [...this.fields(), { key: 'barcode', ar: 'الباركود', en: 'Barcode' }]
      : this.fields(),
  );
  active = computed(() => this.searchFields().filter((f) => this.filters()[f.key]));
  label(f: Criterion) {
    return this.lang.label(f.ar, f.en);
  }
  display(f: Criterion, v: string) {
    const x = this.choices.get(v);
    const label = statusLabels[v];
    return x
      ? this.lang.label(x.nameAr || x.titleAr, x.nameEn || x.titleEn)
      : label && f.options
        ? this.lang.label(...label)
        : v;
  }
  change(f: Criterion, v: string, advanced: boolean) {
    if (advanced) this.draft.update((d) => ({ ...d, [f.key]: v }));
    else if (f === this.visible()[0]) this.text.set(v);
    else
      this.submit({
        ...this.filters(),
        [this.barcode() ? 'barcode' : this.fields()[0].key]:
          this.text() ?? this.filters()[this.barcode() ? 'barcode' : this.fields()[0].key] ?? '',
        [f.key]: v,
      });
  }
  submit(filters: Filters) {
    this.invalid.set(!!(filters['from'] && filters['to'] && filters['from'] >= filters['to']));
    if (this.invalid()) return;
    this.draft.set(null);
    this.text.set(null);
    this.apply.emit(Object.fromEntries(Object.entries(filters).filter(([, v]) => v?.trim())));
  }
  changeChip(f: Criterion) {
    this.submit({ ...this.filters(), [f.key]: '' });
  }
  setMode(barcode: boolean) {
    this.barcode.set(barcode);
    this.text.set('');
    this.submit({ ...this.filters(), q: '', barcode: '' });
  }
  search() {
    const key = this.barcode() ? 'barcode' : this.fields()[0].key;
    this.submit({ ...this.filters(), [key]: this.text() ?? this.filters()[key] ?? '' });
  }
}
