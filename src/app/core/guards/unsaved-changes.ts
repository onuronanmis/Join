import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { AuthService } from '../services/auth';

export interface CanLeave {
  canLeave(): boolean | Promise<boolean>;
}

/** Asks the page before it is left, unless the user is already logged out. */
export const unsavedChangesGuard: CanDeactivateFn<CanLeave> = (component) =>
  !inject(AuthService).isLoggedIn() || component.canLeave();
