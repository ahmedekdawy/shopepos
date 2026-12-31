import type { MenuItem } from '../auth/session.service';
const policies: Record<string, string> = {
  '/items': 'items.view',
  '/users': 'users.view',
  '/roles': 'roles.view',
  '/pages': 'pages.manage',
  '/audit': 'audit.view',
  '/settings': 'settings.manage',
  '/tenant-profile': 'tenant_profile.manage',
  '/support': 'support.create',
  '/notifications': '',
  '/platform/tickets': 'support.manage',
  '/platform/store-types': 'store_types.manage',
  '/platform/tenants': 'tenants.manage',
};
export function permitted(route: string, platform: boolean, allows: (key: string) => boolean) {
  return (
    route === '/' ||
    (Object.hasOwn(policies, route) &&
      platform === route.startsWith('/platform/') &&
      (!policies[route] || allows(policies[route])))
  );
}
export function pathFor(menu: MenuItem[], route: string): MenuItem[] {
  for (const item of menu) {
    if (item.route === route) return [item];
    const found = pathFor(item.children, route);
    if (found.length) return [item, ...found];
  }
  return [];
}
export function menuFor(
  items: MenuItem[],
  platform: boolean,
  allows: (key: string) => boolean,
  catalog = false,
) {
  const prune = (nodes: MenuItem[]): MenuItem[] =>
    nodes.flatMap((item) => {
      const children = prune(item.children);
      if (item.children.length) return children.length ? [{ ...item, children }] : [];
      return (catalog || item.route !== '/items') &&
        item.route !== '/' &&
        permitted(item.route, platform, allows)
        ? [item]
        : [];
    });
  const node = (route: string, titleAr: string, titleEn: string): MenuItem => ({
    route,
    titleAr,
    titleEn,
    children: [],
  });
  const menu = [node('/', 'الرئيسية', 'Home'), ...prune(items)];
  const extra = platform
    ? [
        node('/platform/tenants', 'المحلات', 'Shops'),
        node('/platform/store-types', 'أنواع المحلات', 'Store types'),
        node('/platform/tickets', 'تذاكر الدعم', 'Support tickets'),
      ]
    : [node('/support', 'الدعم الفني', 'Support')];
  return [
    ...menu,
    ...extra.filter((n) => permitted(n.route, platform, allows) && !pathFor(menu, n.route).length),
  ];
}
export const icons: Record<string, string> = {
  '/': 'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',
  '/items': 'M3 7l9-5 9 5v10l-9 5-9-5Z M3 7l9 5 9-5 M12 12v10 M7.5 4.5l9 5',
  '/users': 'M15 21v-2a6 6 0 0 0-12 0v2 M9 3a4 4 0 1 0 .01 0 M17 4a4 4 0 0 1 0 7 M18 14q4 1 4 6',
  '/roles': 'M12 2 3 6v6q1 6 9 10 8-4 9-10V6Z M8 12l3 3 5-6',
  '/pages': 'M5 3h14v18H5Z M9 8h6 M9 12h6 M9 16h4',
  '/audit': 'M4 12a8 8 0 1 0 2-6L3 9 M3 4v5h5 M12 7v6l4 2',
  '/notifications': 'M3 18q3-3 3-8a6 6 0 0 1 12 0q0 5 3 8Z M10 21h4',
  '/support': 'M3 16v-4a9 9 0 1 1 18 0v5q0 4-8 4 M3 12h4v6H3Z M21 12h-4v6h4Z',
  '/settings': 'M3 7h7m4 0h7 M3 17h12m4 0h2 M10 5h4v4h-4Z M15 15h4v4h-4Z',
  '/platform/tenants': 'M4 10v11h16V10 M2 10l3-7h14l3 7Z M9 21v-7h6v7',
};
