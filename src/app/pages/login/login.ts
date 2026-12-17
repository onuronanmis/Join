import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { AuthService } from '../../core/services/auth';
import { ThemeService } from '../../core/services/theme';
import { Button } from '../../shared/components/button/button';
import { FormError } from '../../shared/components/form-error/form-error';
import { LanguageSwitch } from '../../shared/components/language-switch/language-switch';
import { PasswordInput } from '../../shared/components/password-input/password-input';
import { StableText } from '../../shared/components/stable-text/stable-text';
import { Theme } from '../../shared/models/theme.model';
import { contactEmailValidator, requiredTrimmed } from '../../shared/validators/contact.validators';

type LoginField = 'email' | 'password';

const WRONG_CREDENTIALS_KEY = 'login.wrongCredentials';
const INTRO_END_ANIMATION = 'content-fade-in';

const ERROR_KEYS: Record<string, string> = {
  required: 'login.required',
  emailFormat: 'login.emailFormat',
};

const LOGIN_LOGOS: Record<Theme, string> = {
  light: '/assets/icons/login_logo.svg',
  dark: '/assets/icons/login_logo_white.svg',
};

/** The start page with the login form, the guest login and the logo animation. */
@Component({
  host: {
    '[class.intro-active]': 'isIntroActive()',
    '(animationend)': 'endIntro($event)',
  },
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
  selector: 'app-login',
  styleUrl: './login.scss',
  templateUrl: './login.html',
})
export class Login {
  /** Whether the start animation was already played since the app was loaded. */
  private static hasPlayedIntro = false;

  protected readonly isIntroActive = signal(!Login.hasPlayedIntro);
  protected readonly authService = inject(AuthService);
  private readonly theme = inject(ThemeService);
  /** The logo that fits the active theme. */
  protected readonly logoSrc = computed(() => LOGIN_LOGOS[this.theme.activeTheme()]);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder).nonNullable;

  /** The translation key of the error below each field, or an empty string. */
  protected readonly errors = signal({ email: '', password: '' });
  protected readonly hasWrongCredentials = signal(false);

  /** The error key below the password field, also used for wrong credentials. */
  protected readonly passwordError = computed(
    () => this.errors().password || (this.hasWrongCredentials() ? WRONG_CREDENTIALS_KEY : ''),
  );

  protected readonly form = this.formBuilder.group({
    email: ['', [requiredTrimmed, contactEmailValidator]],
    password: ['', requiredTrimmed],
  });

  /** Marks the start animation as played, so it runs only once per app load. */
  constructor() {
    Login.hasPlayedIntro = true;
  }

  /**
   * Ends the start animation after the content has faded in, so a resize does not replay it.
   * @param event The animationend event from inside the login page.
   */
  protected endIntro(event: AnimationEvent): void {
    if (!event.animationName.endsWith(INTRO_END_ANIMATION)) return;
    this.isIntroActive.set(false);
  }

  /**
   * Shows or removes the error of a field. Runs on blur.
   * @param field The name of the form field.
   */
  protected updateError(field: LoginField): void {
    const [errorKey] = Object.keys(this.form.controls[field].errors ?? {});
    const key = errorKey ? ERROR_KEYS[errorKey] : '';
    this.errors.update((errors) => ({ ...errors, [field]: key }));
  }

  /**
   * Removes the error of a field as soon as the field is valid.
   * @param field The name of the form field.
   */
  protected clearError(field: LoginField): void {
    this.hasWrongCredentials.set(false);
    if (this.form.controls[field].valid) this.updateError(field);
  }

  /** Logs the user in with email and password and opens the summary. */
  protected async logIn(): Promise<void> {
    if (this.form.invalid) return this.showAllErrors();
    const { email, password } = this.form.getRawValue();
    const isLoggedIn = await this.authService.logIn(email.trim().toLowerCase(), password);
    if (isLoggedIn) {
      await this.router.navigateByUrl('/summary');
      return;
    }
    this.hasWrongCredentials.set(this.authService.errorCode() === 'invalid_credentials');
  }

  /** Shows the errors of all invalid fields. */
  private showAllErrors(): void {
    this.updateError('email');
    this.updateError('password');
  }

  /** Logs in as guest and opens the summary. */
  protected async logInAsGuest(): Promise<void> {
    const isLoggedIn = await this.authService.logInAsGuest();
    if (isLoggedIn) await this.router.navigateByUrl('/summary');
  }
}
