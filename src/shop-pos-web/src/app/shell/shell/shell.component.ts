import { Component, HostListener, inject, signal } from '@angular/core';
import { RouterOutlet, Router } from '@angular/router';
import { Screen } from '../../shared/screen';
import { InstallService } from '../install.service';

@Component({
  selector: 'shop-shell',
  imports: [RouterOutlet],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss',
})
export class ShellComponent extends Screen {
  readonly install = inject(InstallService);
  private router = inject(Router);
  readonly online = signal(navigator.onLine);
  readonly tour = signal(false);
  @HostListener('window:offline') offline() {
    this.online.set(false);
    this.session.clear();
  }
  @HostListener('window:online') reconnect() {
    this.online.set(true);
  }
  @HostListener('window:keydown', ['$event']) key(e: KeyboardEvent) {
    if (e.altKey && e.key.toLowerCase() === 'l') {
      e.preventDefault();
      document.querySelector<HTMLSelectElement>('header select')?.focus();
    }
    if (e.altKey && e.key.toLowerCase() === 'h') void this.router.navigateByUrl('/');
    if (e.key === 'F1') {
      e.preventDefault();
      void this.router.navigateByUrl('/support');
    }
  }
}
