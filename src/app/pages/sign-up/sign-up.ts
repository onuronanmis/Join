import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { map } from 'rxjs';
import { AuthService } from '../../core/services/auth';
import { ThemeService } from '../../core/services/theme';
import { ToastService } from '../../core/services/toast';
import { Button } from '../../shared/components/button/button';
import { FormError } from '../../shared/components/form-error/form-error';
import { LanguageSwitch } from '../../shared/components/language-switch/language-switch';
import { PasswordInput } from '../../shared/components/password-input/password-input';
import { StableText } from '../../shared/components/stable-text/stable-text';
import { Theme } from '../../shared/models/theme.model';
import {
  contactEmailValidator,
  fullNameValidator,
  passwordStrengthValidator,
  requiredTrimmed,
} from '../../shared/validators/contact.validators';

type SignUpField = 'name' | 'email' | 'password' | 'confirmPassword';

const MIN_PASSWORD_LENGTH = 8;
const EMAIL_TAKEN_CODES: readonly string[] = ['user_already_exists', 'email_exists'];
const EMAIL_TAKEN_KEY = 'signUp.emailTaken';
const PASSWORD_RULES_KEY = 'signUp.passwordRules';
const SUCCESS_KEY = 'toast.signedUp';

const SIGN_UP_LOGOS: Record<Theme, string> = {
  light: '/assets/icons/login_logo.svg',
  dark: '/assets/icons/login_logo_white.svg',
};

const ERROR_KEYS: Record<string, string> = {
  required: 'signUp.required',
  nameFormat: 'signUp.nameFormat',
  emailFormat: 'signUp.emailFormat',
  passwordMismatch: 'signUp.passwordMismatch',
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

/** The sign-up page for creating a new account. */
@Component({
  imports: [
    Button,
    FormError,
    LanguageSwitch,
    PasswordInput,
    ReactiveFormsModule,
    RouterLink,
    StableText,
    TranslatePipe,
  ],
  selector: 'app-sign-up',
  styleUrl: './sign-up.scss',
  templateUrl: './sign-up.html',
})
export class SignUp {
  protected readonly authService = inject(AuthService);
  private readonly theme = inject(ThemeService);
  /** The logo that fits the active theme. */
  protected readonly logoSrc = computed(() => SIGN_UP_LOGOS[this.theme.activeTheme()]);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder).nonNullable;

  protected readonly minPasswordLength = MIN_PASSWORD_LENGTH;
  /** The translation key of the error below each field, or an empty string. */
  protected readonly errors = signal(NO_ERRORS);

  protected readonly form = this.formBuilder.group({
    name: ['', [requiredTrimmed, fullNameValidator]],
    email: ['', [requiredTrimmed, contactEmailValidator]],
    password: [
      '',
      [requiredTrimmed, Validators.minLength(MIN_PASSWORD_LENGTH), passwordStrengthValidator],
    ],
    confirmPassword: ['', [requiredTrimmed, matchPasswordValidator]],
    acceptPrivacy: [false, Validators.requiredTrue],
  });

  /** Whether all fields are valid and the privacy policy is accepted. */
  protected readonly isFormValid = toSignal(
    this.form.statusChanges.pipe(map((status) => status === 'VALID')),
    { initialValue: false },
  );

  /**
   * Shows or removes the error of a field. The password always shows all its rules. Runs on blur.
   * @param field The name of the form field.
   */
  protected updateError(field: SignUpField): void {
    const [errorKey] = Object.keys(this.form.controls[field].errors ?? {});
    const messageKey = field === 'password' ? PASSWORD_RULES_KEY : ERROR_KEYS[errorKey];
    this.errors.update((errors) => ({ ...errors, [field]: errorKey ? messageKey : '' }));
  }

  /**
   * Shows the password error and, if the confirm field is filled, its mismatch error.
   * Runs on focusout.
   */
  protected updatePasswordErrors(): void {
    this.updateError('password');
    if (this.form.controls.confirmPassword.value) this.updateError('confirmPassword');
  }

  /**
   * Removes the error of a field as soon as the field is valid.
   * @param field The name of the form field.
   */
  protected clearError(field: SignUpField): void {
    if (field === 'password') this.recheckConfirmPassword();
    if (this.form.controls[field].valid) this.updateError(field);
  }

  /** Creates the account, shows a toast and opens the login page. */
  protected async signUp(): Promise<void> {
    if (this.form.invalid) return;
    const { name, email, password } = this.form.getRawValue();
    const isSignedUp = await this.authService.signUp(name, email, password);
    if (isSignedUp) {
      this.toastService.showToast(SUCCESS_KEY);
      await this.router.navigateByUrl('/');
      return;
    }
    this.showEmailTakenError();
  }

  /** Shows an error under the email field if the email is already registered. */
  private showEmailTakenError(): void {
    const errorCode = this.authService.errorCode();
    if (!errorCode || !EMAIL_TAKEN_CODES.includes(errorCode)) return;
    this.errors.update((errors) => ({ ...errors, email: EMAIL_TAKEN_KEY }));
  }

  /** Checks the confirm password again after the password changed. */
  private recheckConfirmPassword(): void {
    const confirmPassword = this.form.controls.confirmPassword;
    confirmPassword.updateValueAndValidity();
    if (confirmPassword.valid) this.updateError('confirmPassword');
  }
}
