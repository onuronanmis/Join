import { inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { CanActivateFn, Router } from '@angular/router';
import { Observable, filter, map, take } from 'rxjs';
import { AuthService } from '../services/auth';

/**
 * Waits until it is known whether someone is logged in.
 * @returns An observable that emits the login state once.
 */
function waitForLogInState(): Observable<boolean> {
  const authService = inject(AuthService);
  return toObservable(authService.isReady).pipe(
    filter(Boolean),
    take(1),
    map(() => authService.isLoggedIn()),
  );
}

/** Lets only users and guests with a session in and sends everyone else to the login page. */
export const authGuard: CanActivateFn = () => {
  const router = inject(Router);
  return waitForLogInState().pipe(
    map((isLoggedIn) => (isLoggedIn ? true : router.createUrlTree(['/']))),
  );
};

/** Opens a page only without a session and sends logged-in users to the summary. */
export const loggedOutGuard: CanActivateFn = () => {
  const router = inject(Router);
  return waitForLogInState().pipe(
    map((isLoggedIn) => (isLoggedIn ? router.createUrlTree(['/summary']) : true)),
  );
};
