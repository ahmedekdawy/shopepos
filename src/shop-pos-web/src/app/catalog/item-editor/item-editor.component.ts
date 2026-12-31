import { ItemFormComponent } from '../item-form/item-form.component';
import { viewChild, DestroyRef } from '@angular/core';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Screen } from '../../shared/screen';
import { CATALOG, Item } from '../item-read';
@Component({
  imports: [RouterLink, ItemFormComponent],
  templateUrl: './item-editor.component.html',
  styleUrl: './item-editor.component.scss',
})
export class ItemEditorComponent extends Screen {
  source = inject(CATALOG);
  item = signal<Item | null>(null);
  private destroyed = inject(DestroyRef);
  editor = viewChild(ItemFormComponent);
  hasChanges() {
    return !!this.item() && (this.editor()?.hasChanges() ?? false);
  }
  private router = inject(Router);
  saved() {
    this.item.set(null);
    void this.router.navigate(['/items'], { replaceUrl: true });
  }
  constructor() {
    super();
    const generation = this.session.generation();
    const id = inject(ActivatedRoute).snapshot.paramMap.get('id')!;
    void this.run(async () => {
      const row = await firstValueFrom(this.source.detail(id));
      if (this.destroyed.destroyed || this.session.generation() !== generation) return;
      if (row.id !== id) throw Error('Unexpected item');
      this.item.set(row);
      this.session.memory.detail.set({
        titleAr: row.nameAr || row.code,
        titleEn: row.nameEn || row.code,
        route: '/items/' + id,
        children: [],
      });
    });
  }
}
