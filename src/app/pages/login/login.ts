import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth';
import { Button } from '../../shared/components/button/button';
import { PasswordInput } from '../../shared/components/password-input/password-input';

@Component({
  imports: [Button, PasswordInput, ReactiveFormsModule],
  selector: 'app-login',
  styleUrl: './login.scss',
  templateUrl: './login.html',
})
export class Login {
  protected readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder).nonNullable;

  protected readonly form = this.formBuilder.group({
    email: [''],
    password: [''],
  });

  protected async logInAsGuest(): Promise<void> {
    const isLoggedIn = await this.authService.logInAsGuest();
    if (isLoggedIn) await this.router.navigateByUrl('/summary');
  }
}
