import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { Session } from '../auth/session.service';
import { LanguageService } from '../i18n/language.service';
export function canLeave(dirty: boolean, authorized: boolean, ask: () => boolean) {
  return !dirty || !authorized || ask();
}
export const editorExit: CanDeactivateFn<{ hasChanges: () => boolean }> = (editor) => {
  const session = inject(Session);
  const locale = inject(LanguageService);
  return canLeave(editor.hasChanges(), !!session.profile() && !session.denied(), () =>
    confirm(locale.label('تجاهل التغييرات؟', 'Discard changes?')),
  );
};
