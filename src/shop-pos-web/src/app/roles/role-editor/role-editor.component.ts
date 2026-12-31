import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Screen, Named, text } from '../../shared/screen';
import { PagerComponent } from '../../shared/pager/pager.component';
import { ResultPage } from '../../shared/grid-read';
interface Permission extends Named {
  code: string;
}
interface Grant {
  code: string;
  scope: string;
  limitValue: number | null;
  uncapped: boolean;
}
interface Role extends Named {
  systemKey: string;
  grants: Grant[];
}
export function mergeGrants(original: Grant[], changes: Map<string, Grant | null>) {
  const map = new Map(original.map((g) => [g.code, g]));
  for (const [key, v] of changes)
    if (v) map.set(key, v);
    else map.delete(key);
  return [...map.values()];
}
@Component({
  imports: [ReactiveFormsModule, PagerComponent],
  templateUrl: './role-editor.component.html',
  styleUrl: './role-editor.component.scss',
})
export class RoleEditorComponent extends Screen {
  router = inject(Router);
  id = inject(ActivatedRoute).snapshot.paramMap.get('id')!;
  ar = text();
  en = text();
  query = text();
  ready = signal(false);
  locked = signal(false);
  stale = signal(false);
  private baseline: Grant[] = [];
  private changes = new Map<string, Grant | null>();
  rows = signal<ReturnType<RoleEditorComponent['row']>[]>([]);
  page = signal(1);
  size = signal(20);
  total = signal(0);
  constructor() {
    super();
    void this.init();
  }
  hasChanges() {
    return (
      this.ar.dirty ||
      this.en.dirty ||
      this.changes.size > 0 ||
      this.rows().some(
        (r) => r.enabled.dirty || r.scope.dirty || r.limit.dirty || r.unlimited.dirty,
      )
    );
  }
  init() {
    return this.run(async () => {
      this.ready.set(false);
      this.changes.clear();
      this.rows.set([]);
      this.stale.set(false);
      const title = {
        titleAr: 'دور جديد',
        titleEn: 'New role',
        children: [],
        route: '/roles/' + this.id,
      };
      if (this.id !== 'new') {
        const role = await this.send<Role>('GET', 'roles/' + this.id);
        if (!Array.isArray(role.grants)) throw Error();
        this.baseline = role.grants;
        this.locked.set(role.systemKey === 'Admin');
        title.titleAr = role.nameAr || role.nameEn || '';
        title.titleEn = role.nameEn || title.titleAr;
        this.ar.reset(title.titleAr);
        this.en.reset(title.titleEn);
        await this.fetch(1);
      }
      this.session.memory.detail.set(title);
      this.ready.set(true);
    });
  }
  row(p: Permission, g?: Grant) {
    return {
      p,
      enabled: new FormControl(!!g, { nonNullable: true }),
      scope: new FormControl(g?.scope || 'all', { nonNullable: true }),
      limit: new FormControl<number | null>(g?.limitValue ?? null),
      unlimited: new FormControl(g?.uncapped ?? true, { nonNullable: true }),
    };
  }
  capture() {
    for (const r of this.rows()) {
      if (!(r.enabled.dirty || r.scope.dirty || r.limit.dirty || r.unlimited.dirty)) continue;
      const code = r.p.code;
      const uncapped = code === 'sales.discount' && r.unlimited.value;
      if (
        r.enabled.value &&
        code === 'sales.discount' &&
        !uncapped &&
        (r.limit.value === null || r.limit.invalid)
      ) {
        this.notice.set(this.t('أدخل نسبة من 0 إلى 100', 'Enter a discount from 0 to 100'));
        return false;
      }
      this.changes.set(
        code,
        r.enabled.value
          ? { code, scope: r.scope.value, limitValue: uncapped ? null : r.limit.value, uncapped }
          : null,
      );
    }
    return true;
  }
  private async fetch(page: number, size = this.size()) {
    const result = await this.send<ResultPage<Permission>>(
      'GET',
      'permissions?' +
        new URLSearchParams({ page: String(page), pageSize: String(size), q: this.query.value }),
    );
    const map = new Map(mergeGrants(this.baseline, this.changes).map((g) => [g.code, g]));
    this.rows.set(result.items.map((p) => this.row(p, map.get(p.code))));
    this.page.set(page);
    this.size.set(size);
    this.total.set(result.total);
  }
  search(page = 1, size = this.size()) {
    if (this.capture()) void this.run(() => this.fetch(page, size));
  }
  back() {
    void this.router.navigateByUrl('/roles', { replaceUrl: true });
  }
  save(assign: boolean) {
    if (!this.ready() || this.stale() || this.locked() || !this.capture()) return;
    return this.run(async () => {
      const path = 'roles/' + this.id;
      if (assign) {
        const grants = mergeGrants(this.baseline, this.changes);
        try {
          await this.send('PUT', path + '/grants', { grants, expectedGrants: this.baseline });
        } catch (e) {
          if ((e as { status?: number }).status === 409) {
            this.stale.set(true);
            return;
          }
          throw e;
        }
        this.baseline = grants;
        this.changes.clear();
        this.rows.set([]);
        await this.session.load();
        if (this.ar.dirty || this.en.dirty) await this.fetch(this.page());
      } else {
        const names = { nameAr: this.ar.value, nameEn: this.en.value };
        if (this.id === 'new') await this.send('POST', 'roles', names);
        else await this.send('PATCH', path, names);
        this.ar.markAsPristine();
        this.en.markAsPristine();
      }
      if (this.hasChanges())
        this.notice.set(
          this.t('تم حفظ القسم. توجد تغييرات أخرى.', 'Section saved. Other changes remain.'),
        );
      else this.back();
    });
  }
}
