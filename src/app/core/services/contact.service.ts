import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { RealtimeChannel, RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import { AVATAR_COLORS } from '../../shared/models/contact-colors.data';
import { AuthService } from './auth';
import { SupabaseService } from './supabase';
import { Contact } from '../../shared/models/contact.model';
import { TaskService } from './task.service';
import { ToastService } from './toast';

/** Holds the shared contacts, saves changes in Supabase and follows live updates. */
@Injectable({
  providedIn: 'root',
})
export class ContactService {
  private supabaseService = inject(SupabaseService).client;
  private toastService = inject(ToastService);
  private readonly taskService = inject(TaskService);
  private readonly authService = inject(AuthService);

  readonly contacts = signal<Contact[]>([]);
  readonly isSaving = signal(false);

  /** The id of the contact that belongs to the logged-in user, or `null` if there is none. */
  readonly ownContactId = computed(() => {
    const userId = this.authService.userId();
    if (!userId) return null;
    return this.contacts().find((contact) => contact.user_id === userId)?.id ?? null;
  });

  /** All contacts sorted by name, with the own contact first. */
  readonly sortedContacts = computed(() => {
    const ownId = this.ownContactId();
    const byName = [...this.contacts()].sort((a, b) => a.name.localeCompare(b.name, 'de'));
    const ownContact = byName.filter((contact) => contact.id === ownId);
    return [...ownContact, ...byName.filter((contact) => contact.id !== ownId)];
  });

  /** Listens to live changes of the contacts while someone is logged in. */
  private readonly liveUpdates = effect((onCleanup) => {
    if (!this.authService.userId()) return;
    const channel = this.subscribeToChanges();
    onCleanup(() => void this.supabaseService.removeChannel(channel));
  });

  /** Loads all contacts once the session is known and again whenever the user changes. */
  constructor() {
    effect(() => {
      if (!this.authService.isReady()) return;
      this.authService.userId();
      void this.loadContacts();
    });
  }

  /** Loads all contacts from Supabase and shows an error toast if that fails. */
  async loadContacts(): Promise<void> {
    try {
      this.contacts.set(await this.fetchContacts());
    } catch {
      this.showError();
    }
  }

  /**
   * Creates a contact with a random avatar color and adds it to the list.
   * @param contact The name, email and phone number from the form.
   * @returns The created contact, or `null` if saving failed.
   */
  async createContact(contact: Omit<Contact, 'id' | 'color'>): Promise<Contact | null> {
    return this.runSaving(async () => {
      const newContact = { ...this.normalizeContact(contact), color: this.pickAvatarColor() };
      const created = await this.insertContact(newContact);
      this.upsertContact(created);
      this.toastService.showToast('toast.contactCreated');
      return created;
    }, null);
  }

  /**
   * Saves the changes of a contact and replaces it in the list.
   * For the own contact, the name in the account is changed too.
   * @param id The id of the contact to update.
   * @param changes The new name, email and phone number.
   * @returns The updated contact, or `null` if saving failed.
   */
  async updateContact(id: number, changes: Omit<Contact, 'id' | 'color'>): Promise<Contact | null> {
    return this.runSaving<Contact | null>(async () => {
      const updated = await this.saveContactChanges(id, this.normalizeContact(changes));
      this.contacts.update((contacts) =>
        contacts.map((contact) => (contact.id === id ? updated : contact)),
      );
      if (id === this.ownContactId()) await this.authService.updateUserName(updated.name);
      this.toastService.showToast('toast.contactUpdated');
      return updated;
    }, null);
  }

  /**
   * Deletes a contact and removes it from the list.
   * @param id The id of the contact to delete.
   * @returns `true` if the contact was deleted, otherwise `false`.
   */
  async deleteContact(id: number): Promise<boolean> {
    return this.runSaving<boolean>(async () => {
      await this.removeContact(id);
      this.contacts.update((contacts) => contacts.filter((contact) => contact.id !== id));
      this.taskService.removeAssignee(id);
      this.toastService.showToast('toast.contactDeleted');
      return true;
    }, false);
  }

  /**
   * Subscribes to the contacts table and loads all contacts once the connection is ready.
   * @returns The open realtime channel.
   */
  private subscribeToChanges(): RealtimeChannel {
    return this.supabaseService
      .channel('contacts-changes')
      .on<Contact>(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'contacts' },
        (payload) => this.applyChange(payload),
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') void this.loadContacts();
      });
  }

  /**
   * Applies a live change to the list of contacts.
   * @param payload The change sent by Supabase.
   */
  private applyChange(payload: RealtimePostgresChangesPayload<Contact>): void {
    if (payload.eventType !== 'DELETE') {
      this.upsertContact(payload.new);
      return;
    }
    const { id } = payload.old;
    this.contacts.update((contacts) => contacts.filter((contact) => contact.id !== id));
  }

  /**
   * Replaces a contact in the list, or adds it if it is new.
   * @param changed The new or changed contact.
   */
  private upsertContact(changed: Contact): void {
    this.contacts.update((contacts) =>
      contacts.some((contact) => contact.id === changed.id)
        ? contacts.map((contact) => (contact.id === changed.id ? changed : contact))
        : [...contacts, changed],
    );
  }

  /**
   * Reads all contacts from Supabase, ordered by name.
   * @returns The stored contacts.
   * @throws The Supabase error if the request fails.
   */
  private async fetchContacts(): Promise<Contact[]> {
    const { data, error } = await this.supabaseService.from('contacts').select('*').order('name');

    if (error) throw error;
    return data ?? [];
  }

  /**
   * Inserts a new row into the contacts table.
   * @param contact The contact without its id.
   * @returns The stored contact including its id.
   * @throws The Supabase error if the request fails.
   */
  private async insertContact(contact: Omit<Contact, 'id'>): Promise<Contact> {
    const { data, error } = await this.supabaseService
      .from('contacts')
      .insert(contact)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  /**
   * Updates one row of the contacts table.
   * @param id The id of the contact to update.
   * @param changes The fields to overwrite.
   * @returns The stored contact after the update.
   * @throws The Supabase error if the request fails.
   */
  private async saveContactChanges(
    id: number,
    changes: Partial<Omit<Contact, 'id'>>,
  ): Promise<Contact> {
    const { data, error } = await this.supabaseService
      .from('contacts')
      .update(changes)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  /**
   * Deletes one row of the contacts table.
   * @param id The id of the contact to delete.
   * @throws The Supabase error if the request fails.
   */
  private async removeContact(id: number): Promise<void> {
    const { error } = await this.supabaseService.from('contacts').delete().eq('id', id);

    if (error) throw error;
  }

  /**
   * Runs a write operation, sets `isSaving` meanwhile and shows an error toast if it fails.
   * @param operation The write operation to run.
   * @param fallback The value to return if the operation fails.
   * @returns The result of the operation or the fallback.
   */
  private async runSaving<T>(operation: () => Promise<T>, fallback: T): Promise<T> {
    this.isSaving.set(true);
    try {
      return await operation();
    } catch {
      this.showError();
      return fallback;
    } finally {
      this.isSaving.set(false);
    }
  }

  /**
   * Trims all fields and converts the email to lowercase.
   * @param contact The contact data from the form.
   * @returns The cleaned contact data.
   */
  private normalizeContact(contact: Omit<Contact, 'id' | 'color'>): Omit<Contact, 'id' | 'color'> {
    return {
      name: contact.name.trim(),
      email: contact.email.trim().toLowerCase(),
      phone: contact.phone.trim(),
    };
  }

  /**
   * Picks a random avatar color.
   * @returns The color as a hex value.
   */
  private pickAvatarColor(): string {
    const index = Math.floor(Math.random() * AVATAR_COLORS.length);
    return AVATAR_COLORS[index];
  }

  /** Shows the general error toast. */
  private showError(): void {
    this.toastService.showToast('toast.error');
  }
}
