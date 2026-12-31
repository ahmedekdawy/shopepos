import {
  Component,
  ElementRef,
  viewChild,
  input,
  output,
  inject,
  afterNextRender,
} from '@angular/core';
import { LanguageService } from '../../i18n/language.service';
@Component({
  selector: 'shop-drawer',
  templateUrl: './drawer.component.html',
  styleUrl: './drawer.component.scss',
})
export class DrawerComponent {
  title = input.required<string>();
  dismiss = output<void>();
  parent = input('');
  start = input(false);
  lang = inject(LanguageService);
  dialog = viewChild.required<ElementRef<HTMLDialogElement>>('panel');
  private opener = document.activeElement;
  constructor() {
    afterNextRender(() => {
      const el = this.dialog().nativeElement;
      if (el.showModal) el.showModal();
      else el.open = true;
    });
  }
  ngOnDestroy() {
    this.dialog()?.nativeElement.close?.();
    if (this.opener instanceof HTMLElement && this.opener.isConnected) this.opener.focus();
  }
}
