import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Screen, Named, text } from '../../shared/screen';
import { SwPush } from '@angular/service-worker';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
interface Item {
  id: string;
  title: string;
  body: string;
  isRead: boolean;
  link: string;
}
interface Channel {
  type: string;
  inApp: boolean;
  push: boolean;
}
@Component({
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './inbox.component.html',
  styleUrl: './inbox.component.scss',
})
export class InboxComponent extends Screen {
  push = inject(SwPush);
  items = signal<Item[]>([]);
  prefs = ['test', 'support'].map((type) => ({
    type,
    inApp: new FormControl(true, { nonNullable: true }),
    push: new FormControl(false, { nonNullable: true }),
  }));
  constructor() {
    super();
    void this.run(async () => {
      await this.load();
      for (const p of await this.list<Channel>('me/notification-preferences')) {
        const row = this.prefs.find((x) => x.type === p.type);
        row?.inApp.setValue(p.inApp);
        row?.push.setValue(p.push);
      }
      if (this.push.isEnabled) {
        const existing = await firstValueFrom(this.push.subscription);
        if (existing && localStorage.getItem('deviceId')) await this.bind(existing);
      }
    });
  }
  async load() {
    this.items.set(await this.list('me/notifications'));
  }
  read(item: Item) {
    return this.run(async () => {
      await this.send('PATCH', 'me/notifications/' + item.id, { isRead: true });
      await this.load();
    });
  }
  save(type: string, inApp: boolean, push: boolean) {
    return this.run(() => this.send('PUT', 'me/notification-preferences', { type, inApp, push }));
  }
  test() {
    return this.run(async () => {
      await this.send('POST', 'notifications/test');
      await this.load();
    });
  }
  async bind(s: PushSubscription) {
    const id = localStorage.getItem('deviceId') ?? crypto.randomUUID();
    await this.send('PUT', 'me/push-subscriptions/' + id, {
      endpoint: s.endpoint,
      ...s.toJSON().keys,
    });
    localStorage.setItem('deviceId', id);
  }
  subscribe() {
    return this.run(async () =>
      this.bind(
        await this.push.requestSubscription({
          serverPublicKey: this.session.profile()!.vapidPublicKey!,
        }),
      ),
    );
  }
  remove() {
    return this.run(async () => {
      const id = localStorage.getItem('deviceId');
      if (id) await this.send('DELETE', 'me/push-subscriptions/' + id);
      localStorage.removeItem('deviceId');
      await this.push.unsubscribe();
    });
  }
}
