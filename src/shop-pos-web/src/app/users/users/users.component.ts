import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Screen, Named, text } from '../../shared/screen';
interface User {
  id: string;
  fullName: string | null;
  userName: string;
  isActive: boolean;
}
@Component({
  imports: [ReactiveFormsModule],
  templateUrl: './users.component.html',
  styleUrl: './users.component.scss',
})
export class UsersComponent extends Screen {
  users = signal<User[]>([]);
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
  constructor() {
    super();
    void this.run(async () => {
      await this.load();
      if (this.users().length) await this.open(this.users()[0], false);
    });
  }
  async load() {
    this.users.set(await this.list('users'));
  }
  clear() {
    this.id.set('');
    this.form.reset();
    this.temporary.set('');
  }
  async open(u: User, select = true) {
    const item = await this.send<{ user: User; roleIds: string[]; roles: Named[] }>(
      'GET',
      'users/' + u.id,
    );
    this.roles.set(item.roles);
    if (select) {
      this.clear();
      this.id.set(u.id);
      this.form.patchValue({
        ...item.user,
        fullName: item.user.fullName ?? '',
        roleIds: item.roleIds,
      });
    }
  }
  edit(u: User) {
    return this.run(() => this.open(u));
  }
  save() {
    return this.run(async () => {
      await this.send(
        this.id() ? 'PATCH' : 'POST',
        this.id() ? 'users/' + this.id() : 'users',
        this.form.getRawValue(),
      );
      this.clear();
      await this.load();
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
      await this.load();
    });
  }
}
