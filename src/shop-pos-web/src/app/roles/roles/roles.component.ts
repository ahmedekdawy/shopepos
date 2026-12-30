import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Screen, Named, text } from '../../shared/screen';
interface Permission extends Named {
  code: string;
}
interface Role extends Named {
  systemKey: string;
  grants: { code: string; scope: string; limitValue: number | null }[];
}
@Component({
  imports: [ReactiveFormsModule],
  templateUrl: './roles.component.html',
  styleUrl: './roles.component.scss',
})
export class RolesComponent extends Screen {
  roles = signal<Role[]>([]);
  permissions: Permission[] = [];
  selection = text();
  ar = text();
  en = text();
  protectedRole = signal(false);
  rows = signal<ReturnType<RolesComponent['row']>[]>([]);
  constructor() {
    super();
    void this.run(async () => {
      this.permissions = await this.list('permissions');
      await this.reload();
    });
  }
  async reload() {
    this.roles.set(await this.list('roles'));
    this.select();
  }
  row(p: Permission, role?: Role) {
    const g = role?.grants.find((x) => x.code === p.code);
    return {
      p,
      enabled: new FormControl(!!g),
      scope: text(g?.scope ?? 'all'),
      limit: new FormControl<number | null>(g?.limitValue ?? null),
      unlimited: new FormControl(g?.limitValue === null),
    };
  }
  select() {
    const role = this.roles().find((x) => x.id === this.selection.value);
    this.protectedRole.set(role?.systemKey === 'Admin');
    this.ar.setValue(role?.nameAr ?? '');
    this.en.setValue(role?.nameEn ?? '');
    this.rows.set(this.permissions.map((p) => this.row(p, role)));
  }
  save(assign: boolean) {
    return this.run(async () => {
      const path = 'roles/' + this.selection.value;
      if (assign) {
        const grants = this.rows()
          .filter((x) => x.enabled.value)
          .map((x) => {
            const uncapped = x.p.code === 'sales.discount' && x.unlimited.value;
            return {
              code: x.p.code,
              scope: x.scope.value,
              limitValue: uncapped ? null : x.limit.value,
              uncapped,
            };
          });
        await this.send('PUT', path + '/grants', { grants });
        await this.session.load();
      } else {
        const names = { nameAr: this.ar.value, nameEn: this.en.value };
        if (this.selection.value) await this.send('PATCH', path, names);
        else this.selection.setValue((await this.send<{ id: string }>('POST', 'roles', names)).id);
      }
      await this.reload();
    });
  }
}
