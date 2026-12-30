import { UploadsComponent } from '../../files/uploads/uploads.component';
import { RouterLink } from '@angular/router';
import { Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { MenuComponent } from '../../navigation/menu/menu.component';
import { Session } from '../../auth/session.service';

@Component({
  imports: [UploadsComponent, RouterLink, TranslatePipe, MenuComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class Home {
  readonly session = inject(Session);
}
