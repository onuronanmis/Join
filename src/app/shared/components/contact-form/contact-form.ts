import {
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { ContactService } from '../../../core/services/contact.service';
import { Contact } from '../../models/contact.model';
import {
  contactEmailValidator,
  contactPhoneValidator,
  fullNameValidator,
  requiredTrimmed,
  uniqueEmailValidator,
} from '../../validators/contact.validators';
import { Avatar } from '../avatar/avatar';
import { Button } from '../button/button';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';
import { FormError } from '../form-error/form-error';
import { UnsavedChanges } from '../overlay/unsaved-changes';
import { ERROR_KEYS, NO_ERRORS } from './contact-form.data';

/** The form for adding a contact, or for editing one if `contact` is set. */
@Component({
  imports: [ReactiveFormsModule, TranslatePipe, Avatar, Button, ConfirmDialog, FormError],
  providers: [{ provide: UnsavedChanges, useExisting: ContactForm }],
  selector: 'app-contact-form',
  styleUrl: './contact-form.scss',
  templateUrl: './contact-form.html',
})
export class ContactForm implements UnsavedChanges {
  private readonly contactService = inject(ContactService);
  private readonly formBuilder = inject(FormBuilder).nonNullable;

  /** The contact to edit, or `undefined` to add a new one. */
  readonly contact = input<Contact>();
  /** Emits the contact after it was saved. */
  readonly saved = output<Contact>();
  /** Emits after the contact was deleted. */
  readonly deleted = output<void>();
  /** Emits when the form should be closed without saving. */
  readonly closed = output<void>();

  protected readonly isSaving = this.contactService.isSaving;
  protected readonly errors = signal(NO_ERRORS);
  protected readonly isDeleteConfirmOpen = signal(false);

  protected readonly form = this.formBuilder.group({
    name: ['', [requiredTrimmed, fullNameValidator]],
    email: [
      '',
      [
        requiredTrimmed,
        contactEmailValidator,
        uniqueEmailValidator(() => untracked(() => this.getTakenEmails())),
      ],
    ],
    phone: ['', [requiredTrimmed, contactPhoneValidator]],
  });

  /** The id of the edited contact, or `undefined` for a new one. */
  private readonly contactId = computed(() => this.contact()?.id);
  /** The values the form started with, used to find unsaved changes. */
  private startValues = this.readValues();

  /** Fills or clears the form only when another contact is opened. */
  private readonly resetFormWhenContactChanges = effect(() => {
    this.contactId();
    const contact = untracked(this.contact);

    this.form.reset({
      name: contact?.name ?? '',
      email: contact?.email ?? '',
      phone: contact?.phone ?? '',
    });

    this.startValues = this.readValues();
    this.errors.set(NO_ERRORS);
  });

  /**
   * Updates the error key of a field. Runs on blur, so new messages never appear while typing.
   * @param field The name of the form field.
   */
  protected updateError(field: 'name' | 'email' | 'phone'): void {
    const [errorKey] = Object.keys(this.form.controls[field].errors ?? {});
    const key = errorKey ? ERROR_KEYS[errorKey] : '';

    this.errors.update((errors) => ({ ...errors, [field]: key }));
  }

  /**
   * Removes the error message of a field as soon as the field is valid.
   * @param field The name of the form field.
   */
  protected clearError(field: 'name' | 'email' | 'phone'): void {
    if (this.form.controls[field].valid) this.updateError(field);
  }

  /**
   * Checks whether the values differ from the start values.
   * @returns `true` if there are unsaved changes.
   */
  hasUnsavedChanges(): boolean {
    return this.readValues() !== this.startValues;
  }

  /**
   * Reads the form values as text, so they can be compared.
   * @returns The values as JSON.
   */
  private readValues(): string {
    return JSON.stringify(this.form.getRawValue());
  }

  /** Saves the form if it is valid and emits the saved contact. */
  protected async save(): Promise<void> {
    if (this.form.invalid || this.isSaving()) {
      return;
    }

    this.errors.set(NO_ERRORS);
    const savedContact = await this.saveContact();

    if (savedContact) {
      this.saved.emit(savedContact);
    }
  }

  /**
   * Collects the emails of all other contacts.
   * @returns The emails in lowercase, without the email of the edited contact.
   */
  private getTakenEmails(): string[] {
    const currentId = this.contact()?.id;

    return this.contactService
      .contacts()
      .filter((contact) => contact.id !== currentId)
      .map((contact) => contact.email.toLowerCase());
  }

  /**
   * Updates the edited contact or creates a new one.
   * @returns The saved contact, or `null` if saving failed.
   */
  private saveContact(): Promise<Contact | null> {
    const values = this.form.getRawValue();
    const currentContact = this.contact();

    return currentContact
      ? this.contactService.updateContact(currentContact.id, values)
      : this.contactService.createContact(values);
  }

  /** Deletes the edited contact and emits `deleted` on success. */
  protected async delete(): Promise<void> {
    const currentContact = this.contact();
    this.isDeleteConfirmOpen.set(false);

    if (!currentContact) {
      return;
    }

    const wasDeleted = await this.contactService.deleteContact(currentContact.id);

    if (wasDeleted) {
      this.deleted.emit();
    }
  }
}
