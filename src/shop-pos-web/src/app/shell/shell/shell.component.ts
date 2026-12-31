import { CATALOG } from '../../catalog/item-read';
import { computed } from '@angular/core';
import { NavigationEnd } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DrawerComponent } from '../../shared/drawer/drawer.component';
import { MenuComponent } from '../../navigation/menu/menu.component';
import { BreadcrumbsComponent } from '../../navigation/breadcrumbs/breadcrumbs.component';
import { menuFor, pathFor } from '../../navigation/navigation';
import { Component, HostListener, inject, signal } from '@angular/core';
import { RouterOutlet, Router } from '@angular/router';
import { Screen } from '../../shared/screen';
import { InstallService } from '../install.service';

@Component({
  selector: 'shop-shell',
  imports: [RouterOutlet, MenuComponent, BreadcrumbsComponent, DrawerComponent],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss',
})
export class ShellComponent extends Screen {
  catalog = inject(CATALOG, { optional: true });
  readonly install = inject(InstallService);
  private router = inject(Router);
  compact = signal(false);
  mobile = signal(false);
  url = signal(this.router.url);
  menu = computed(() =>
    menuFor(
      this.session.menu(),
      this.session.profile()?.tenantId === null,
      (k) => this.session.allows(k),
      !!this.catalog,
    ),
  );
  path = computed(() => {
    const route = this.url().split(/[?#]/)[0];
    const parent = route.replace(/^\/(roles|pages|items|users)\/[^/]+$/, '/$1');
    const path = pathFor(this.menu(), parent);
    const detail = this.session.memory.detail();
    return detail && detail.route === route ? [...path, detail] : path;
  });
  constructor() {
    super();
    this.router.events.pipe(takeUntilDestroyed()).subscribe((e) => {
      if (e instanceof NavigationEnd) {
        this.url.set(e.urlAfterRedirects);
        if (!/^\/(roles|pages|items|users)(\/|$)/.test(e.urlAfterRedirects))
          this.session.memory.clear();
        this.mobile.set(false);
        if (e.urlAfterRedirects !== '/') this.session.denied.set(false);
        requestAnimationFrame(() => document.querySelector<HTMLElement>('#page-title')?.focus());
      }
    });
  }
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
      if (this.session.profile()?.tenantId === null) this.tour.set(true);
      else void this.router.navigateByUrl('/support');
    }
  }
}
