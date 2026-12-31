import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Screen, Named } from '../../shared/screen';
import { GridComponent } from '../../shared/grid/grid.component';
import { Column, Criterion } from '../../shared/grid-view';
interface Role extends Named {
  grants: unknown[];
}
@Component({
  imports: [GridComponent],
  templateUrl: './roles.component.html',
  styleUrl: './roles.component.scss',
})
export class RolesComponent extends Screen {
  router = inject(Router);
  fields: Criterion[] = [
    { key: 'q', ar: 'اسم الدور', en: 'Role name' },
    { key: 'permissionId', ar: 'الصلاحية', en: 'Permission', path: 'permissions' },
  ];
  columns: Column<Role>[] = [
    { ar: 'الدور', en: 'Role', value: (r) => this.label(r) },
    { ar: 'عدد الصلاحيات', en: 'Permissions', value: (r) => String(r.grants.length) },
  ];
}
