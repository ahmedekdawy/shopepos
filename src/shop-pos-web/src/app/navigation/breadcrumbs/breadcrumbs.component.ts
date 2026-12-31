import { Component, input, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MenuItem } from '../../auth/session.service';
import { LanguageService } from '../../i18n/language.service';
@Component({
  selector: 'shop-breadcrumbs',
  imports: [RouterLink],
  templateUrl: './breadcrumbs.component.html',
  styleUrl: './breadcrumbs.component.scss',
})
export class BreadcrumbsComponent {
  path = input.required<MenuItem[]>();
  lang = inject(LanguageService);
}
