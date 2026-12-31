import { icons } from '../navigation';
import { RouterLinkActive } from '@angular/router';
import { LanguageService } from '../../i18n/language.service';
import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { MenuItem } from '../../auth/session.service';

@Component({
  selector: 'shop-menu',
  imports: [RouterLink, RouterLinkActive, MenuComponent],
  templateUrl: './menu.component.html',
  styleUrl: './menu.component.scss',
})
export class MenuComponent {
  readonly items = input.required<MenuItem[]>();
  compact = input(false);
  lang = inject(LanguageService);
  icons = icons;
}
