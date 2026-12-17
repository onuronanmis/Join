import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { AuthService } from '../services/auth';

/** A page or overlay that can ask the user before it is left. */
export interface CanLeave {
  /** Returns `true` if it can be left, or a promise with the answer of the user. */
  canLeave(): boolean | Promise<boolean>;
}

/** Asks the page before it is left, unless the user is already logged out. */
export const unsavedChangesGuard: CanDeactivateFn<CanLeave> = (component) =>
  !inject(AuthService).isLoggedIn() || component.canLeave();
