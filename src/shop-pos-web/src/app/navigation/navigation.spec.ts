import { menuFor, pathFor } from './navigation';
const users = { titleAr: 'أ', titleEn: 'Users', route: '/users', children: [] };
it('preserves authorized ancestors and prunes unknown and denied paths', () => {
  const source = [
    { ...users, route: '/group', children: [users, { ...users, route: '/unknown' }] },
  ];
  expect(menuFor(source, false, () => false)).toHaveLength(1);
  const menu = menuFor(source, false, (p) => p === 'users.view');
  expect(pathFor(menu, '/users').map((x) => x.route)).toEqual(['/group', '/users']);
  expect(pathFor(menu, '/unknown')).toEqual([]);
  expect(pathFor(menu, '/platform/tenants')).toEqual([]);
});
