import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { AuthService } from '../services/auth';

export interface CanLeave {
  canLeave(): boolean | Promise<boolean>;
}

export const unsavedChangesGuard: CanDeactivateFn<CanLeave> = (component) =>
  !inject(AuthService).isLoggedIn() || component.canLeave();
