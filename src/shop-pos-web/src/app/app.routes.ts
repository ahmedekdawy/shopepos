import { CATALOG } from './catalog/item-read';
import { pathFor } from './navigation/navigation';
import { editorExit } from './shared/record-editor';
import { permitted } from './navigation/navigation';
import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { Session } from './auth/session.service';

export const signedIn: CanActivateFn = async (_, state) => {
  const router = inject(Router);
  const session = inject(Session);
  const catalog = inject(CATALOG, { optional: true });
  if (!(await session.restore())) return router.parseUrl('/login');
  const path =
    '/' +
    state.url
      .split(/[?#]/)[0]
      .split('/')
      .slice(1, state.url.startsWith('/platform/') ? 3 : 2)
      .join('/');
  if (path === '/items' && (!catalog || !pathFor(session.menu(), path).length))
    return router.parseUrl('/');
  if (permitted(path, session.profile()?.tenantId === null, (k) => session.allows(k))) return true;
  session.denied.set(true);
  return router.parseUrl('/');
};

export const routes: Routes = [
  {
    path: 'items',
    canDeactivate: [editorExit],
    canActivate: [signedIn],
    loadComponent: () => import('./catalog/items/items.component').then((m) => m.ItemsComponent),
  },
  {
    path: 'items/:id',
    canDeactivate: [editorExit],
    canActivate: [signedIn],
    loadComponent: () =>
      import('./catalog/item-editor/item-editor.component').then((m) => m.ItemEditorComponent),
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./tenancy/registration/registration.component').then((m) => m.RegistrationComponent),
  },
  {
    path: 'activate',
    loadComponent: () =>
      import('./tenancy/activation/activation.component').then((m) => m.ActivationComponent),
  },
  {
    path: 'users/:id',
    canActivate: [signedIn],
    canDeactivate: [editorExit],
    loadComponent: () => import('./users/users/users.component').then((m) => m.UsersComponent),
  },
  {
    path: 'users',
    canDeactivate: [editorExit],
    canActivate: [signedIn],
    loadComponent: () => import('./users/users/users.component').then((m) => m.UsersComponent),
  },
  {
    path: 'platform/tenants',
    canDeactivate: [editorExit],
    canActivate: [signedIn],
    loadComponent: () =>
      import('./platform/approvals/approvals.component').then((m) => m.ApprovalsComponent),
  },
  {
    path: 'platform/store-types',
    canDeactivate: [editorExit],
    data: { types: true },
    canActivate: [signedIn],
    loadComponent: () =>
      import('./platform/approvals/approvals.component').then((m) => m.ApprovalsComponent),
  },
  {
    path: 'roles/:id',
    canActivate: [signedIn],
    canDeactivate: [editorExit],
    loadComponent: () =>
      import('./roles/role-editor/role-editor.component').then((m) => m.RoleEditorComponent),
  },
  {
    path: 'roles',
    canActivate: [signedIn],
    loadComponent: () => import('./roles/roles/roles.component').then((m) => m.RolesComponent),
  },
  {
    path: 'pages/:id',
    canActivate: [signedIn],
    canDeactivate: [editorExit],
    loadComponent: () => import('./pages/pages/pages.component').then((m) => m.PagesComponent),
  },
  {
    path: 'pages',
    canDeactivate: [editorExit],
    canActivate: [signedIn],
    loadComponent: () => import('./pages/pages/pages.component').then((m) => m.PagesComponent),
  },
  {
    path: 'audit',
    canActivate: [signedIn],
    loadComponent: () => import('./audit/audit/audit.component').then((m) => m.AuditComponent),
  },
  {
    path: 'settings',
    canActivate: [signedIn],
    loadComponent: () =>
      import('./settings/settings/settings.component').then((m) => m.SettingsComponent),
  },
  {
    path: 'tenant-profile',
    canActivate: [signedIn],
    loadComponent: () =>
      import('./settings/settings/settings.component').then((m) => m.SettingsComponent),
  },
  {
    path: 'notifications',
    canActivate: [signedIn],
    loadComponent: () =>
      import('./notifications/inbox/inbox.component').then((m) => m.InboxComponent),
  },
  {
    path: 'support',
    canDeactivate: [editorExit],
    canActivate: [signedIn],
    loadComponent: () =>
      import('./support/tickets/tickets.component').then((m) => m.TicketsComponent),
  },
  {
    path: 'platform/tickets',
    canDeactivate: [editorExit],
    data: { platform: true },
    canActivate: [signedIn],
    loadComponent: () =>
      import('./support/tickets/tickets.component').then((m) => m.TicketsComponent),
  },
  {
    path: 'login',
    loadComponent: () => import('./auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: '',
    canActivate: [signedIn],
    loadComponent: () => import('./shell/home/home.component').then((m) => m.Home),
  },
  { path: '**', redirectTo: '' },
];
