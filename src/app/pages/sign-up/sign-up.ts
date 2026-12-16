import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../../core/services/auth';
import { Button } from '../../shared/components/button/button';
import { FormError } from '../../shared/components/form-error/form-error';
import { PasswordInput } from '../../shared/components/password-input/password-input';
import {
  contactEmailValidator,
  fullNameValidator,
  requiredTrimmed,
} from '../../shared/validators/contact.validators';

type SignUpField = 'name' | 'email' | 'password' | 'confirmPassword';

const MIN_PASSWORD_LENGTH = 6;

const ERROR_MESSAGES: Record<string, string> = {
  required: 'This field is required.',
  nameFormat: 'Enter first and last name without numbers.',
  emailFormat: 'Enter a valid email address.',
  minlength: `Use at least ${MIN_PASSWORD_LENGTH} characters.`,
  passwordMismatch: "Your passwords don't match. Please try again.",
};

const NO_ERRORS: Record<SignUpField, string> = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
};

/**
 * Checks that the confirm password matches the password of the same form.
 * @param control The confirm password control.
 * @returns `{ passwordMismatch: true }` if both differ, otherwise `null`.
 */
function matchPasswordValidator(control: AbstractControl): ValidationErrors | null {
  const password = control.parent?.get('password')?.value;
  return !control.value || control.value === password ? null : { passwordMismatch: true };
}

@Component({
  imports: [Button, FormError, PasswordInput, ReactiveFormsModule, RouterLink],
  selector: 'app-sign-up',
  styleUrl: './sign-up.scss',
  templateUrl: './sign-up.html',
})
export class SignUp {
  protected readonly authService = inject(AuthService);
  private readonly formBuilder = inject(FormBuilder).nonNullable;

  protected readonly errors = signal(NO_ERRORS);

  protected readonly form = this.formBuilder.group({
    name: ['', [requiredTrimmed, fullNameValidator]],
    email: ['', [requiredTrimmed, contactEmailValidator]],
    password: ['', [requiredTrimmed, Validators.minLength(MIN_PASSWORD_LENGTH)]],
    confirmPassword: ['', [requiredTrimmed, matchPasswordValidator]],
    acceptPrivacy: [false, Validators.requiredTrue],
  });

  protected readonly isFormValid = toSignal(
    this.form.statusChanges.pipe(map((status) => status === 'VALID')),
    { initialValue: false },
  );

  /**
   * Shows or removes the error of a field. Runs on blur.
   * @param field The name of the form field.
   */
  protected updateError(field: SignUpField): void {
    const [errorKey] = Object.keys(this.form.controls[field].errors ?? {});
    const message = errorKey ? ERROR_MESSAGES[errorKey] : '';
    this.errors.update((errors) => ({ ...errors, [field]: message }));
  }

  /**
   * Removes the error of a field as soon as the field is valid.
   * @param field The name of the form field.
   */
  protected clearError(field: SignUpField): void {
    if (field === 'password') this.recheckConfirmPassword();
    if (this.form.controls[field].valid) this.updateError(field);
  }

  /** Checks the confirm password again after the password changed. */
  private recheckConfirmPassword(): void {
    const confirmPassword = this.form.controls.confirmPassword;
    confirmPassword.updateValueAndValidity();
    if (confirmPassword.valid) this.updateError('confirmPassword');
  }
}
