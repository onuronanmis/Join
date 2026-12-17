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

/** Handles sign-up, login, guest login and logout, and provides the current session. */
@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly supabase = inject(SupabaseService).client;
  private readonly auth = this.supabase.auth;
  private readonly toastService = inject(ToastService);

  readonly session = signal<Session | null>(null);
  /** Whether the stored session was checked, so guards and data services can start. */
  readonly isReady = signal(false);
  readonly isSaving = signal(false);
  /** The Supabase error code of the last request, or `null` if there is none. */
  readonly errorCode = signal<string | null>(null);
  /** Whether the user has just logged in, so the summary shows the greeting intro. */
  readonly isFreshLogin = signal(false);
  /** Whether a user or guest is logged in. */
  readonly isLoggedIn = computed(() => this.session() !== null);
  /** Whether the session is known and nobody is logged in. */
  readonly isLoggedOut = computed(() => this.isReady() && !this.isLoggedIn());

  /** Whether the current session belongs to a guest. */
  readonly isGuest = computed(() => this.session()?.user.is_anonymous ?? false);

  /** The name from the user metadata, or an empty string for guests. */
  readonly userName = computed<string>(() => this.session()?.user.user_metadata['name'] ?? '');
  /** The id of the logged-in user or guest, or `null` without a session. */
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

  /**
   * Saves a changed name in the account, so the greeting and the initials follow it.
   * @param name The new name of the logged-in user.
   * @throws The Supabase error if the request fails.
   */
  async updateUserName(name: string): Promise<void> {
    if (name === this.userName()) return;
    const { error } = await this.auth.updateUser({ data: { name } });
    if (error) throw error;
  }

  /** Marks the login as no longer fresh, so the greeting intro is shown only once. */
  clearFreshLogin(): void {
    this.isFreshLogin.set(false);
  }

  /**
   * Runs a login request and marks the login as fresh if it worked.
   * @param request The Supabase Auth call to run.
   * @returns `true` if the login worked, otherwise `false`.
   */
  private async runLogIn(request: () => Promise<{ error: unknown }>): Promise<boolean> {
    const isLoggedIn = await this.runAuth(request);
    if (isLoggedIn) this.isFreshLogin.set(true);
    return isLoggedIn;
  }

  /**
   * Creates the account, saves the own contact and ends the session that the sign-up has started.
   * @param name The name of the user.
   * @param email The normalized email address.
   * @param password The password from the form.
   * @returns An object with the error, which is `null` if everything worked.
   */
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

  /** Creates or links the own contact again if it is missing after the login. */
  private async restoreOwnContact(): Promise<void> {
    const user = this.session()?.user;
    const name = this.userName();
    if (!user?.email || !name) return;
    const { data, error } = await this.findOwnContact(user.id);
    if (error || data) return;
    await this.saveOwnContact(user.id, name, user.email);
  }

  /**
   * Looks up the contact that is linked to a user.
   * @param userId The id of the user.
   * @returns The Supabase request with the id of the contact, or `null` if there is none.
   */
  private findOwnContact(userId: string) {
    return this.supabase
      .from('contacts')
      .select('id')
      .eq('user_id', userId)
      .limit(1)
      .maybeSingle<{ id: number }>();
  }

  /**
   * Links a contact with the same email to the user, or creates a new one.
   * @param userId The id of the user.
   * @param name The name of the user.
   * @param email The normalized email address.
   * @returns The Supabase error, or `null` if it worked.
   */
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

  /**
   * Looks up a contact with the given email that is not linked to a user yet.
   * @param email The normalized email address.
   * @returns The Supabase request with the id of the contact, or `null` if there is none.
   */
  private findUnlinkedContact(email: string) {
    return this.supabase
      .from('contacts')
      .select('id')
      .eq('email', email)
      .is('user_id', null)
      .limit(1)
      .maybeSingle<{ id: number }>();
  }

  /**
   * Links a contact to a user and gives it the name of the user.
   * @param id The id of the contact.
   * @param userId The id of the user.
   * @param name The name of the user.
   * @returns The Supabase error, or `null` if it worked.
   */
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

  /**
   * Creates the contact of a user with a random avatar color.
   * @param userId The id of the user.
   * @param name The name of the user.
   * @param email The normalized email address.
   * @returns The Supabase error, or `null` if it worked.
   */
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
    this.toastService.showToast('toast.error');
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
