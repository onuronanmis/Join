import { Injectable, computed, inject, signal } from '@angular/core';
import { PostgrestError, Session, isAuthApiError } from '@supabase/supabase-js';
import { AVATAR_COLORS } from '../../shared/models/contact-colors.data';
import { SupabaseService } from './supabase';
import { ToastService } from './toast';

const EXPECTED_ERROR_CODES: readonly string[] = [
  'invalid_credentials',
  'user_already_exists',
  'email_exists',
];

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly supabase = inject(SupabaseService).client;
  private readonly auth = this.supabase.auth;
  private readonly toastService = inject(ToastService);

  readonly session = signal<Session | null>(null);
  readonly isReady = signal(false);
  readonly isSaving = signal(false);
  readonly errorCode = signal<string | null>(null);
  readonly isFreshLogin = signal(false);
  /** Whether a user or guest is logged in. */
  readonly isLoggedIn = computed(() => this.session() !== null);
  readonly isLoggedOut = computed(() => this.isReady() && !this.isLoggedIn());

  /** Whether the current session belongs to a guest. */
  readonly isGuest = computed(() => this.session()?.user.is_anonymous ?? false);

  /** The name from the user metadata, or an empty string for guests. */
  readonly userName = computed<string>(() => this.session()?.user.user_metadata['name'] ?? '');
  readonly userId = computed(() => this.session()?.user.id ?? null);

  /** Keeps the session signal in sync with Supabase Auth. */
  constructor() {
    this.auth.onAuthStateChange((_event, session) => {
      this.session.set(session);
      this.isReady.set(true);
    });
  }

  /**
   * Logs a user in with email and password.
   * @param email The email address from the form.
   * @param password The password from the form.
   * @returns `true` if the login worked, otherwise `false`.
   */
  async logIn(email: string, password: string): Promise<boolean> {
    const isLoggedIn = await this.runLogIn(() =>
      this.auth.signInWithPassword({ email: this.normalizeEmail(email), password }),
    );
    if (isLoggedIn) void this.restoreOwnContact();
    return isLoggedIn;
  }

  /**
   * Logs in as a guest without an account.
   * @returns `true` if the login worked, otherwise `false`.
   */
  async logInAsGuest(): Promise<boolean> {
    return this.runLogIn(() => this.auth.signInAnonymously());
  }

  /**
   * Creates an account with the name in the user metadata, adds the own contact and logs out.
   * @param name The full name from the form.
   * @param email The email address from the form.
   * @param password The password from the form.
   * @returns `true` if the account and the contact were created, otherwise `false`.
   */
  async signUp(name: string, email: string, password: string): Promise<boolean> {
    return this.runAuth(() =>
      this.createAccount(name.trim(), this.normalizeEmail(email), password),
    );
  }

  /**
   * Ends the current session.
   * @returns `true` if the logout worked, otherwise `false`.
   */
  async logOut(): Promise<boolean> {
    const isLoggedOut = await this.runAuth(() => this.auth.signOut());
    if (isLoggedOut) this.clearFreshLogin();
    return isLoggedOut;
  }

  clearFreshLogin(): void {
    this.isFreshLogin.set(false);
  }

  private async runLogIn(request: () => Promise<{ error: unknown }>): Promise<boolean> {
    const isLoggedIn = await this.runAuth(request);
    if (isLoggedIn) this.isFreshLogin.set(true);
    return isLoggedIn;
  }

  private async createAccount(
    name: string,
    email: string,
    password: string,
  ): Promise<{ error: unknown }> {
    const { data, error } = await this.auth.signUp({
      email,
      password,
      options: { data: { name } },
    });
    if (error || !data.user) return { error };
    const contactError = await this.saveOwnContact(data.user.id, name, email);
    await this.auth.signOut();
    return { error: contactError };
  }

  private async restoreOwnContact(): Promise<void> {
    const user = this.session()?.user;
    const name = this.userName();
    if (!user?.email || !name) return;
    const { data, error } = await this.findOwnContact(user.id);
    if (error || data) return;
    await this.saveOwnContact(user.id, name, user.email);
  }

  private findOwnContact(userId: string) {
    return this.supabase
      .from('contacts')
      .select('id')
      .eq('user_id', userId)
      .limit(1)
      .maybeSingle<{ id: number }>();
  }

  private async saveOwnContact(
    userId: string,
    name: string,
    email: string,
  ): Promise<PostgrestError | null> {
    const { data, error } = await this.findUnlinkedContact(email);
    if (error) return error;
    if (!data) return this.insertOwnContact(userId, name, email);
    return this.linkContact(data.id, userId, name);
  }

  private findUnlinkedContact(email: string) {
    return this.supabase
      .from('contacts')
      .select('id')
      .eq('email', email)
      .is('user_id', null)
      .limit(1)
      .maybeSingle<{ id: number }>();
  }

  private async linkContact(
    id: number,
    userId: string,
    name: string,
  ): Promise<PostgrestError | null> {
    const { error } = await this.supabase
      .from('contacts')
      .update({ name, user_id: userId })
      .eq('id', id);
    return error;
  }

  private async insertOwnContact(
    userId: string,
    name: string,
    email: string,
  ): Promise<PostgrestError | null> {
    const color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
    const { error } = await this.supabase
      .from('contacts')
      .insert({ name, email, phone: '', color, user_id: userId });
    return error;
  }

  /**
   * Runs an auth request, tracks the saving state and handles errors.
   * @param request The Supabase Auth call to run.
   * @returns `true` if the request worked, otherwise `false`.
   */
  private async runAuth(request: () => Promise<{ error: unknown }>): Promise<boolean> {
    this.isSaving.set(true);
    this.errorCode.set(null);
    try {
      const { error } = await request();
      if (error) throw error;
      return true;
    } catch (error) {
      this.handleError(error);
      return false;
    } finally {
      this.isSaving.set(false);
    }
  }

  /**
   * Shows an error toast unless the error is expected, like wrong credentials.
   * @param error The error thrown by the auth request.
   */
  private handleError(error: unknown): void {
    const code = isAuthApiError(error) ? (error.code ?? null) : null;
    this.errorCode.set(code);
    if (code && EXPECTED_ERROR_CODES.includes(code)) return;
    this.toastService.showToast('Something went wrong. Please try again.');
  }

  /**
   * Trims an email address and converts it to lowercase.
   * @param email The email address from the form.
   * @returns The normalized email address.
   */
  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }
}
