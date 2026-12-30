import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { MenuItem } from '../../auth/session.service';

@Component({
  selector: 'shop-menu',
  imports: [RouterLink, MenuComponent],
  templateUrl: './menu.component.html',
  styleUrl: './menu.component.scss',
})
export class MenuComponent {
  readonly items = input.required<MenuItem[]>();
  readonly i18n = inject(TranslateService);
}
