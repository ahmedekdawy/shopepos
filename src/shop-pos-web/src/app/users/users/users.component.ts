import { ActivatedRoute, Router } from '@angular/router';
import { viewChild } from '@angular/core';
import { GridComponent } from '../../shared/grid/grid.component';
import { Column, Criterion, statusFilter } from '../../shared/grid-view';
import { DrawerComponent } from '../../shared/drawer/drawer.component';
import { LookupComponent } from '../../shared/lookup/lookup.component';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Screen, Named, text } from '../../shared/screen';
interface User {
  id: string;
  fullName: string | null;
  userName: string;
  isActive: boolean;
  roles?: Named[];
}
@Component({
  imports: [ReactiveFormsModule, GridComponent, DrawerComponent, LookupComponent],
  templateUrl: './users.component.html',
  styleUrl: './users.component.scss',
})
export class UsersComponent extends Screen {
  router = inject(Router);
  direct = inject(ActivatedRoute).snapshot.paramMap.get('id');
  constructor() {
    super();
    if (this.direct) void this.run(() => this.open(this.direct!));
  }
  back() {
    void this.router.navigateByUrl('/users', { replaceUrl: true });
  }
  grid = viewChild.required<GridComponent<User>>(GridComponent);
  fields: Criterion[] = [
    { key: 'q', ar: 'الاسم أو اسم المستخدم', en: 'Name or username' },
    { key: 'roleId', ar: 'الدور', en: 'Role', path: 'users/role-options' },
    { ...statusFilter('true', 'false'), key: 'isActive' },
  ];
  columns: Column<User>[] = [
    { ar: 'الاسم', en: 'Name', value: (u) => u.fullName || u.userName },
    { ar: 'اسم المستخدم', en: 'Username', value: (u) => u.userName },
    {
      ar: 'الأدوار',
      en: 'Roles',
      value: (u) => u.roles?.map((r) => this.label(r)).join(', ') || '',
    },
    {
      ar: 'الحالة',
      en: 'Status',
      value: (u) => (u.isActive ? this.t('نشط', 'Active') : this.t('غير نشط', 'Inactive')),
      badge: true,
    },
  ];
  editing = signal(false);
  newUser() {
    this.clear();
    this.notice.set('');
    this.editing.set(true);
  }
  hasChanges() {
    return this.editing() && this.form.dirty;
  }
  close() {
    if (this.direct) {
      this.back();
      return;
    }
    if (
      !this.busy() &&
      (!this.form.dirty || confirm(this.t('تجاهل التغييرات؟', 'Discard changes?')))
    )
      this.clear();
  }
  roles = signal<Named[]>([]);
  id = signal('');
  temporary = signal('');
  form = new FormGroup({
    fullName: text(),
    userName: text(),
    password: text(),
    isActive: new FormControl(true, { nonNullable: true }),
    roleIds: new FormControl<string[]>([], { nonNullable: true }),
  });
  clear() {
    this.editing.set(false);
    this.roles.set([]);
    this.id.set('');
    this.form.reset();
    this.temporary.set('');
  }
  async open(id: string) {
    const item = await this.send<{ user: User; roleIds: string[]; roles: Named[] }>(
      'GET',
      'users/' + id,
    );

    if (item.user) {
      this.clear();
      this.roles.set(item.roles.filter((r) => item.roleIds.includes(r.id)));
      this.id.set(id);
      this.session.memory.detail.set({
        route: '/users/' + id,
        titleAr: item.user.userName,
        titleEn: item.user.userName,
        children: [],
      });
      this.editing.set(true);
      this.form.patchValue({
        ...item.user,
        fullName: item.user.fullName ?? '',
        roleIds: item.roleIds,
      });
    }
  }
  addRole(id: string, nameAr: string, nameEn: string) {
    if (!id || this.form.controls.roleIds.value.includes(id)) return;
    this.roles.update((r) => [...r, { id, nameAr, nameEn }]);
    this.setRoles();
  }
  removeRole(id: string) {
    this.roles.update((r) => r.filter((x) => x.id !== id));
    this.setRoles();
  }
  setRoles() {
    this.form.controls.roleIds.setValue(this.roles().map((x) => x.id));
    this.form.markAsDirty();
  }
  edit(u: User) {
    void this.router.navigate(['/users', u.id]);
  }
  save() {
    return this.run(async () => {
      await this.send(
        this.id() ? 'PATCH' : 'POST',
        this.id() ? 'users/' + this.id() : 'users',
        this.form.getRawValue(),
      );
      this.clear();
      if (this.direct) this.back();
      else this.grid().refresh();
      await this.session.load();
    });
  }
  reset() {
    return this.run(async () =>
      this.temporary.set(
        (
          await this.send<{ temporaryPassword: string }>(
            'POST',
            'users/' + this.id() + '/reset-password',
          )
        ).temporaryPassword,
      ),
    );
  }
  retire() {
    return this.run(async () => {
      await this.send('DELETE', 'users/' + this.id());
      this.clear();
      if (this.direct) this.back();
      else this.grid().refresh();
    });
  }
}
