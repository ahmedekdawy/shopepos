import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Screen } from '../../shared/screen';

@Component({
  imports: [RouterLink],
  templateUrl: './activation.component.html',
  styleUrl: './activation.component.scss',
})
export class ActivationComponent extends Screen {
  state = signal<'working' | 'done' | 'error'>('working');
  constructor() {
    super();
    const token = inject(ActivatedRoute).snapshot.queryParamMap.get('token');
    if (!token) {
      this.state.set('error');
      return;
    }
    void this.run(async () => {
      try {
        await this.send('POST', 'registrations/activate', { token });
        this.state.set('done');
      } catch {
        this.state.set('error');
      }
    });
  }
}
