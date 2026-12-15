import { Routes } from '@angular/router';
import { authGuard, loggedOutGuard } from './core/guards/auth';
import { unsavedChangesGuard } from './core/guards/unsaved-changes';
import { MainLayout } from './layout/main-layout/main-layout';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    canActivate: [loggedOutGuard],
    loadComponent: () => import('./pages/login/login').then((m) => m.Login),
    title: 'Join | Log in',
  },
  {
    path: 'sign-up',
    canActivate: [loggedOutGuard],
    loadComponent: () => import('./pages/sign-up/sign-up').then((m) => m.SignUp),
    title: 'Join | Sign up',
  },
  {
    path: '',
    component: MainLayout,
    children: [
      {
        path: 'summary',
        canActivate: [authGuard],
        loadComponent: () => import('./pages/summary/summary').then((m) => m.Summary),
        title: 'Join | Summary',
      },
      {
        path: 'add-task',
        canActivate: [authGuard],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./pages/add-task/add-task').then((m) => m.AddTask),
        title: 'Join | Add Task',
      },
      {
        path: 'board',
        canActivate: [authGuard],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./pages/board/board').then((m) => m.Board),
        title: 'Join | Board',
      },
      {
        path: 'contacts',
        canActivate: [authGuard],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./pages/contacts/contacts').then((m) => m.Contacts),
        title: 'Join | Contacts',
      },
      {
        path: 'privacy-policy',
        loadComponent: () =>
          import('./pages/privacy-policy/privacy-policy').then((m) => m.PrivacyPolicy),
        title: 'Join | Privacy Policy',
      },
      {
        path: 'legal-notice',
        loadComponent: () => import('./pages/legal-notice/legal-notice').then((m) => m.LegalNotice),
        title: 'Join | Legal Notice',
      },
      {
        path: 'help',
        canActivate: [authGuard],
        loadComponent: () => import('./pages/help/help').then((m) => m.Help),
        title: 'Join | Help',
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
