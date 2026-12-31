import { mergeGrants } from './role-editor.component';
it('carries grants outside visible permission pages including limits and uncapped discounts', () => {
  const original = ['users.view', 'pages.manage', 'sales.discount'].map((code) => ({
    code,
    scope: 'own',
    limitValue: code === 'sales.discount' ? 15 : null,
    uncapped: false,
  }));
  expect(mergeGrants(original, new Map([['pages.manage', null]]))).toEqual([
    original[0],
    original[2],
  ]);
  const uncapped = { ...original[2], limitValue: null, uncapped: true };
  expect(mergeGrants(original, new Map([['sales.discount', uncapped]]))).toEqual([
    original[0],
    original[1],
    uncapped,
  ]);
});
