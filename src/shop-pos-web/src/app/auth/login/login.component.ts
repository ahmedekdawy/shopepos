import { RouterLink } from '@angular/router';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';
import { Api, requiredText } from '../../shared/api';
import { Session } from '../session.service';

@Component({
  imports: [RouterLink, ReactiveFormsModule, TranslatePipe],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  readonly session = inject(Session);
  private api = inject(Api);
  readonly form = new FormGroup({
    userName: requiredText(),
    platform: new FormControl(false, { nonNullable: true }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(8)],
    }),
  });
  readonly message = signal('');
  readonly busy = signal(false);
  readonly challenge = signal('');
  cancel() {
    this.challenge.set('');
    this.form.controls.password.reset();
    this.message.set('');
  }
  async submit() {
    if (this.busy() || this.form.invalid) return;
    this.busy.set(true);
    this.message.set('');
    const { userName, password, platform } = this.form.getRawValue();
    try {
      if (this.challenge()) {
        await firstValueFrom(
          this.api.request('POST', 'auth/change-temporary-password', {
            challenge: this.challenge(),
            newPassword: password,
          }),
        );
        this.challenge.set('');
        this.message.set('changed');
      } else this.challenge.set(await this.session.login(userName, password, platform));
    } catch {
      this.message.set('failed');
    } finally {
      this.form.controls.password.reset();
      this.busy.set(false);
    }
  }
}
