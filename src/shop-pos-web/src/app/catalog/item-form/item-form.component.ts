import { Component, inject, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { Screen, text } from '../../shared/screen';
import { CATALOG, Item, ItemChanges } from '../item-read';

@Component({
  selector: 'shop-item-form',
  imports: [ReactiveFormsModule],
  templateUrl: './item-form.component.html',
  styleUrl: './item-form.component.scss',
})
export class ItemFormComponent extends Screen {
  row = input.required<Item>();
  saved = output<void>();
  private source = inject(CATALOG);
  private generation = this.session.generation();
  form = new FormGroup({
    nameAr: text(),
    nameEn: text(),
    isActive: new FormControl(false, { nonNullable: true }),
    salePrice: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^\d+(\.\d+)?$/)],
    }),
  });
  ngOnInit() {
    const { nameAr, nameEn, isActive, salePrice } = this.row();
    this.form.reset({ nameAr: nameAr ?? '', nameEn: nameEn ?? '', isActive, salePrice });
  }
  editable() {
    return (
      !!this.source.update &&
      this.generation === this.session.generation() &&
      this.session.allows('items.view') &&
      this.session.allows('items.manage')
    );
  }
  priceAllowed() {
    return this.editable() && this.session.allows('items.price.change');
  }
  changes() {
    const row = this.row(),
      value = this.form.getRawValue();
    const changes: ItemChanges = {};
    for (const key of ['nameAr', 'nameEn'] as const) {
      const name = value[key].trim() || null;
      if (name !== (row[key]?.trim() || null)) changes[key] = name;
    }
    if (value.isActive !== row.isActive) changes.isActive = value.isActive;
    if (this.priceAllowed() && value.salePrice !== row.salePrice)
      changes.salePrice = value.salePrice;
    return changes;
  }
  hasChanges() {
    return this.editable() && Object.keys(this.changes()).length > 0;
  }
  save() {
    const v = this.form.getRawValue();
    if (!this.hasChanges() || !this.source.update) return;
    if (!v.nameAr.trim() && !v.nameEn.trim()) {
      this.notice.set(this.t('أدخل اسم الصنف', 'Enter an item name'));
      return;
    }
    if (this.priceAllowed() && this.form.invalid) {
      this.notice.set(this.t('أدخل سعراً صحيحاً', 'Enter a valid price'));
      return;
    }
    void this.run(async () => {
      await firstValueFrom(this.source.update!(this.row().id, this.changes()));
      if (this.generation === this.session.generation()) this.saved.emit();
    });
  }
}
