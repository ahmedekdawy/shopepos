import { CATALOG } from '../../catalog/item-read';
import { UploadsComponent } from '../../files/uploads/uploads.component';
import { RouterLink } from '@angular/router';
import { Component, computed, inject, effect } from '@angular/core';
import { LanguageService } from '../../i18n/language.service';
import { MenuItem } from '../../auth/session.service';
import { Screen } from '../../shared/screen';
import { menuFor, icons } from '../../navigation/navigation';
import { REPORT_SECTIONS, heights } from './report-sections';
import { Dashboard } from './dashboard';
function leaves(tree: MenuItem[]): MenuItem[] {
  return tree.flatMap((n) => (n.children.length ? leaves(n.children) : [n]));
}
@Component({
  imports: [UploadsComponent, RouterLink],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class Home extends Screen {
  catalog = inject(CATALOG, { optional: true });
  locale = inject(LanguageService);
  icons = icons;
  dashboard = new Dashboard();
  shortcuts = computed(() =>
    leaves(
      menuFor(
        this.session.menu(),
        this.session.profile()?.tenantId === null,
        (key) => this.session.allows(key),
        !!this.catalog,
      ),
    )
      .filter((x) => x.route !== '/')
      .slice(0, 6),
  );
  heights = heights;
  sectionTitle(id: string) {
    switch (id) {
      case 'sales':
        return this.t('مبيعات اليوم', 'Today’s sales');
      case 'invoices':
        return this.t('الفواتير', 'Invoices');
      case 'trend':
        return this.t('اتجاه المبيعات', 'Sales trend');
      case 'transactions':
        return this.t('آخر المعاملات', 'Recent transactions');
      case 'stock':
        return this.t('مخزون منخفض', 'Low stock');
      default:
        return '';
    }
  }
  private sources = inject(REPORT_SECTIONS, { optional: true });
  constructor() {
    super();
    effect(() => {
      const profile = this.session.profile();
      const locale = this.locale.locale;
      this.dashboard.clear();
      if (!profile?.tenantId) return;
      for (const source of this.sources ?? []) {
        if (this.session.allows(source.permission))
          void this.dashboard.read(source.id, () => source.read(locale));
      }
    });
  }
  ngOnDestroy() {
    this.dashboard.clear();
  }
}
