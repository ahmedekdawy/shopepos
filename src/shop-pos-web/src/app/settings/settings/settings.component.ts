import { UploadsComponent } from '../../files/uploads/uploads.component';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Screen, Named, text } from '../../shared/screen';
import { ActivatedRoute } from '@angular/router';
@Component({
  imports: [ReactiveFormsModule, UploadsComponent],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
})
export class SettingsComponent extends Screen {
  shop = inject(ActivatedRoute).snapshot.routeConfig?.path === 'settings';
  settings = new FormGroup({
    language: text('ar'),
    tax: new FormControl(0),
    uploadBytes: new FormControl(20971520),
    logoBytes: new FormControl(2097152),
  });
  profile = new FormGroup(
    {
      nameAr: text(),
      nameEn: text(),
      descriptionAr: text(),
      descriptionEn: text(),
      mobile: text(),
      address: text(),
      whatsappNumber: text(),
      latitude: new FormControl<number | null>(null),
      longitude: new FormControl<number | null>(null),
    },
    {
      validators: (group) =>
        group.value.nameAr?.trim() || group.value.nameEn?.trim() ? null : { shopName: true },
    },
  );
  sharing = new FormGroup({
    publishProfile: new FormControl(false),
    shareItemsToLanding: new FormControl(false),
    publishedFields: new FormControl<string[]>([]),
  });
  constructor() {
    super();
    void this.run(async () => {
      if (this.shop) this.settings.patchValue(await this.send('GET', 'settings'));
      else if (this.session.allows('tenant_profile.manage')) {
        const data = await this.send<typeof this.profile.value & typeof this.sharing.value>(
          'GET',
          'tenant/profile',
        );
        this.profile.patchValue(data);
        this.sharing.patchValue(data);
      }
    });
  }
  save(path: string, body: unknown) {
    return this.run(async () => {
      await this.send('PUT', path, body);
      this.notice.set(this.t('تم الحفظ', 'Saved'));
    });
  }
}
