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
    title: 'pageTitle.logIn',
  },
  {
    path: 'sign-up',
    canActivate: [loggedOutGuard],
    loadComponent: () => import('./pages/sign-up/sign-up').then((m) => m.SignUp),
    title: 'pageTitle.signUp',
  },
  {
    path: '',
    component: MainLayout,
    children: [
      {
        path: 'summary',
        canActivate: [authGuard],
        loadComponent: () => import('./pages/summary/summary').then((m) => m.Summary),
        title: 'pageTitle.summary',
      },
      {
        path: 'add-task',
        canActivate: [authGuard],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./pages/add-task/add-task').then((m) => m.AddTask),
        title: 'pageTitle.addTask',
      },
      {
        path: 'board',
        canActivate: [authGuard],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./pages/board/board').then((m) => m.Board),
        title: 'pageTitle.board',
      },
      {
        path: 'contacts',
        canActivate: [authGuard],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./pages/contacts/contacts').then((m) => m.Contacts),
        title: 'pageTitle.contacts',
      },
      {
        path: 'privacy-policy',
        loadComponent: () =>
          import('./pages/privacy-policy/privacy-policy').then((m) => m.PrivacyPolicy),
        title: 'pageTitle.privacyPolicy',
      },
      {
        path: 'legal-notice',
        loadComponent: () => import('./pages/legal-notice/legal-notice').then((m) => m.LegalNotice),
        title: 'pageTitle.legalNotice',
      },
      {
        path: 'help',
        canActivate: [authGuard],
        loadComponent: () => import('./pages/help/help').then((m) => m.Help),
        title: 'pageTitle.help',
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
