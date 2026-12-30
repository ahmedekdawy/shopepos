import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { Session } from './auth/session.service';

export const signedIn: CanActivateFn = async () => {
  const router = inject(Router);
  return (await inject(Session).restore()) || router.parseUrl('/login');
};

export const routes: Routes = [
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
    path: 'users',
    canActivate: [signedIn],
    loadComponent: () => import('./users/users/users.component').then((m) => m.UsersComponent),
  },
  {
    path: 'platform/tenants',
    canActivate: [signedIn],
    loadComponent: () => import('./platform/approvals/approvals.component').then((m) => m.ApprovalsComponent),
  },
  {
    path: 'platform/store-types',
    data: { types: true },
    canActivate: [signedIn],
    loadComponent: () => import('./platform/approvals/approvals.component').then((m) => m.ApprovalsComponent),
  },
  {
    path: 'roles',
    canActivate: [signedIn],
    loadComponent: () => import('./roles/roles/roles.component').then((m) => m.RolesComponent),
  },
  {
    path: 'pages',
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
    loadComponent: () => import('./settings/settings/settings.component').then((m) => m.SettingsComponent),
  },
  {
    path: 'tenant-profile',
    canActivate: [signedIn],
    loadComponent: () => import('./settings/settings/settings.component').then((m) => m.SettingsComponent),
  },
  {
    path: 'notifications',
    canActivate: [signedIn],
    loadComponent: () => import('./notifications/inbox/inbox.component').then((m) => m.InboxComponent),
  },
  {
    path: 'support',
    canActivate: [signedIn],
    loadComponent: () => import('./support/tickets/tickets.component').then((m) => m.TicketsComponent),
  },
  {
    path: 'platform/tickets',
    data: { platform: true },
    canActivate: [signedIn],
    loadComponent: () => import('./support/tickets/tickets.component').then((m) => m.TicketsComponent),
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
