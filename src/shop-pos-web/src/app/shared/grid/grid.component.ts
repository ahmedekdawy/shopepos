import { restoreRow } from '../grid-return';
import { CATALOG } from '../../catalog/item-read';
import { Component, effect, inject, input, output, signal, TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { LanguageService } from '../../i18n/language.service';
import { Session } from '../../auth/session.service';
import { Api } from '../api';
import { Column, Criterion, GridView } from '../grid-view';
import { readPage, ResultPage } from '../grid-read';
import { PagerComponent } from '../pager/pager.component';
import { GridFiltersComponent } from '../grid-filters/grid-filters.component';
@Component({
  selector: 'shop-grid',
  imports: [GridFiltersComponent, PagerComponent, NgTemplateOutlet],
  templateUrl: './grid.component.html',
  styleUrl: './grid.component.scss',
})
export class GridComponent<T extends { id: string }> {
  path = input.required<string>();
  columns = input.required<Column<T>[]>();
  fields = input.required<Criterion[]>();
  sort = input.required<string>();
  sortIndex = input(0);
  open = output<T>();
  detail = input<TemplateRef<unknown>>();
  secondary = signal('');
  expanded = signal('');
  catalog = inject(CATALOG, { optional: true });
  lang = inject(LanguageService);
  session = inject(Session);
  api = inject(Api);
  view = signal<GridView>({ page: 1, size: 20, filters: {}, desc: false, sort: '' });
  result = signal<ResultPage<T> | null>(null);
  error = signal(false);
  loading = signal(false);
  reload = signal(0);
  private committedView?: GridView;
  private saved?: ReturnType<Session['memory']['take']>;
  select(row: T) {
    if (['users', 'pages', 'roles', 'items'].includes(this.path()))
      this.session.memory.remember(
        this.path(),
        this.session.generation(),
        this.committedView ?? this.view(),
        row.id,
      );
    this.open.emit(row);
  }
  ngOnInit() {
    this.saved = this.session.memory?.take(this.path(), this.session.generation());
    if (this.saved) {
      this.view.set(this.saved.view);
      return;
    }
    this.view.update((v) => ({ ...v, sort: this.sort(), desc: this.sort() === 'createdAt' }));
  }
  constructor() {
    effect((cleanup) => {
      const query = this.view();
      this.reload();
      const locale = this.lang.locale;
      this.session.generation();
      if (!query.sort || !this.session.profile()) {
        this.result.set(null);
        return;
      }
      this.loading.set(true);
      this.error.set(false);
      this.expanded.set('');
      this.secondary.set('');
      const sub = readPage<T>(this.api, this.path(), query, true, this.catalog, locale).subscribe({
        next: (data) => {
          this.committedView = { ...query, page: data.page };
          this.result.set(data);
          this.loading.set(false);
          const focused = document.activeElement?.getAttribute('data-row');
          if (focused && !data.items.some((x) => x.id === focused))
            document.getElementById('page-title')?.focus();
          const previous = this.saved;
          this.saved = undefined;
          if (previous) requestAnimationFrame(() => restoreRow(previous.id, previous.scroll));
        },
        error: () => {
          this.committedView = undefined;
          this.result.set(null);
          this.error.set(true);
          this.loading.set(false);
        },
      });
      cleanup(() => sub.unsubscribe());
    });
  }
  hasFilters() {
    return Object.keys(this.view().filters).length > 0;
  }
  refresh() {
    if (this.committedView && this.view().page !== this.committedView.page)
      this.view.set(this.committedView);
    else this.reload.update((n) => n + 1);
  }
  update(change: Partial<GridView>) {
    this.view.update((v) => ({ ...v, page: 1, ...change }));
  }
}
