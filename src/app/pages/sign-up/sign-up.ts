import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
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
};

const NO_ERRORS: Record<SignUpField, string> = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
};

@Component({
  imports: [FormError, PasswordInput, ReactiveFormsModule, RouterLink],
  selector: 'app-sign-up',
  styleUrl: './sign-up.scss',
  templateUrl: './sign-up.html',
})
export class SignUp {
  private readonly formBuilder = inject(FormBuilder).nonNullable;

  protected readonly errors = signal(NO_ERRORS);

  protected readonly form = this.formBuilder.group({
    name: ['', [requiredTrimmed, fullNameValidator]],
    email: ['', [requiredTrimmed, contactEmailValidator]],
    password: ['', [requiredTrimmed, Validators.minLength(MIN_PASSWORD_LENGTH)]],
    confirmPassword: ['', requiredTrimmed],
  });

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
    if (this.form.controls[field].valid) this.updateError(field);
  }
}
