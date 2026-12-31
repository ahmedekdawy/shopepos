import { Component, input, output, computed, inject } from '@angular/core';
import { LanguageService } from '../../i18n/language.service';
@Component({
  selector: 'shop-pager',
  templateUrl: './pager.component.html',
  styleUrl: './pager.component.scss',
})
export class PagerComponent {
  total = input.required<number>();
  size = input.required<number>();
  page = input.required<number>();
  jump = output<number>();
  resize = output<number>();
  lang = inject(LanguageService);
  pages = computed(() => Math.ceil(this.total() / this.size()));
  end = computed(() => Math.min(this.page() * this.size(), this.total()));
  go(n: number) {
    if (Number.isInteger(n) && n > 0 && n <= this.pages()) this.jump.emit(n);
  }
}
