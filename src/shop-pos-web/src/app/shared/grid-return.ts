import { Injectable, signal } from '@angular/core';
import { GridView } from './grid-view';
import type { MenuItem } from '../auth/session.service';
@Injectable({ providedIn: 'root' })
export class GridReturn {
  private saved?: { path: string; generation: number; view: GridView; id: string; scroll: number };
  detail = signal<MenuItem | null>(null);
  remember(path: string, generation: number, view: GridView, id: string) {
    this.saved = { path, generation, view, id, scroll: window.scrollY };
  }
  take(path: string, generation: number) {
    const value = this.saved;
    this.saved = undefined;
    return value?.path === path && value.generation === generation ? value : undefined;
  }
  clear() {
    this.saved = undefined;
    this.detail.set(null);
  }
}

export function restoreRow(id: string, scroll: number) {
  const target = Array.from(document.querySelectorAll<HTMLElement>('[data-row]')).find(
    (el) => el.dataset['row'] === id,
  );
  if (target) {
    target.focus({ preventScroll: true });
    window.scrollTo(0, scroll);
  } else document.getElementById('page-title')?.focus();
}
