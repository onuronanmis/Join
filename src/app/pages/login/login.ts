import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth';
import { Button } from '../../shared/components/button/button';

@Component({
  imports: [Button],
  selector: 'app-login',
  styleUrl: './login.scss',
  templateUrl: './login.html',
})
export class Login {
  protected readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected async logInAsGuest(): Promise<void> {
    const isLoggedIn = await this.authService.logInAsGuest();
    if (isLoggedIn) await this.router.navigateByUrl('/summary');
  }
}
