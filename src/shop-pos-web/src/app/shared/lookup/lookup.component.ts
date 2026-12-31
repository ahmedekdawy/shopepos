import { Component, input, inject, signal, effect, output } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Api } from '../api';
import { LanguageService } from '../../i18n/language.service';
import { Choice } from '../grid-view';
import { ResultPage } from '../grid-read';
@Component({
  selector: 'shop-lookup',
  imports: [ReactiveFormsModule],
  templateUrl: './lookup.component.html',
  styleUrl: './lookup.component.scss',
})
export class LookupComponent {
  path = input.required<string>();
  label = input.required<string>();
  value = input('');
  exclude = input('');
  selectChoice = output<Choice>();
  lang = inject(LanguageService);
  field = new FormControl('', { nonNullable: true });
  more = signal(false);
  page = signal(1);
  term = signal('');
  data = signal<ResultPage<Choice> | null>(null);
  failure = signal(false);
  retry = signal(0);
  selected = signal<Choice | null>(null);
  api = inject(Api);
  title(x: Choice) {
    return this.lang.label(x.nameAr || x.titleAr, x.nameEn || x.titleEn) || x.code || x.id;
  }
  constructor() {
    effect((cleanup) => {
      const p = new URLSearchParams({ page: String(this.page()), pageSize: '20', q: this.term() });
      this.failure.set(false);
      this.data.set(null);
      this.retry();
      const sub = this.api
        .request<ResultPage<Choice>>('GET', this.path() + '?' + p)
        .subscribe({ next: (r) => this.data.set(r), error: () => this.failure.set(true) });
      cleanup(() => sub.unsubscribe());
    });
    effect(() => {
      const id = this.value(),
        data = this.data();
      this.field.setValue(id);
      const option = data?.items.find((i) => i.id === id);
      if (option) this.selected.set(option);
      if (!id) this.selected.set(null);
    });
  }
  choose() {
    const x = this.data()?.items.find((i) => i.id === this.field.value) || { id: '' };
    this.selected.set(x);
    this.selectChoice.emit(x);
    if (!this.value()) {
      this.field.setValue('');
      this.selected.set(null);
    }
  }
}
