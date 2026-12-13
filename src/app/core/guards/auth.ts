import { inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { CanActivateFn, Router } from '@angular/router';
import { Observable, filter, map, take } from 'rxjs';
import { AuthService } from '../services/auth';

function waitForLogInState(): Observable<boolean> {
  const authService = inject(AuthService);
  return toObservable(authService.isReady).pipe(
    filter(Boolean),
    take(1),
    map(() => authService.isLoggedIn()),
  );
}

export const authGuard: CanActivateFn = () => {
  const router = inject(Router);
  return waitForLogInState().pipe(
    map((isLoggedIn) => (isLoggedIn ? true : router.createUrlTree(['/']))),
  );
};

export const loggedOutGuard: CanActivateFn = () => {
  const router = inject(Router);
  return waitForLogInState().pipe(
    map((isLoggedIn) => (isLoggedIn ? router.createUrlTree(['/summary']) : true)),
  );
};
