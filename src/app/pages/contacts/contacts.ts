import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { CanLeave } from '../../core/guards/unsaved-changes';
import { ContactService } from '../../core/services/contact.service';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { ContactForm } from '../../shared/components/contact-form/contact-form';
import { Overlay } from '../../shared/components/overlay/overlay';
import { PageTitle } from '../../shared/components/page-title/page-title';
import { getShortcut } from '../../shared/keyboard';
import { Contact } from '../../shared/models/contact.model';
import { ContactDetail } from './components/contact-detail/contact-detail';
import { ContactList } from './components/contact-list/contact-list';

/** The contacts page with the list, the details and the overlay for adding and editing. */
@Component({
  host: { '(document:keydown)': 'handleKeydown($event)' },
  imports: [
    ConfirmDialog,
    ContactDetail,
    ContactForm,
    ContactList,
    Overlay,
    PageTitle,
    TranslatePipe,
  ],
  selector: 'app-contacts',
  styleUrl: './contacts.scss',
  templateUrl: './contacts.html',
})
export class Contacts implements CanLeave {
  private readonly contactService = inject(ContactService);
  private readonly injector = inject(Injector);
  private readonly contactList = viewChild.required(ContactList);
  private readonly backButton = viewChild<ElementRef<HTMLButtonElement>>('backButton');
  private readonly overlay = viewChild(Overlay);

  protected readonly contacts = this.contactService.contacts;

  /** The id of the contact in the detail view, if one is selected. */
  protected readonly selectedId = signal<number | undefined>(undefined);

  protected readonly isOverlayOpen = signal(false);

  /** The contact in the edit overlay, or `undefined` when a new one is added. */
  protected readonly editedContact = signal<Contact | undefined>(undefined);

  /** The contact to delete. The confirmation is open while it is set. */
  protected readonly contactToDelete = signal<Contact | undefined>(undefined);

  /** The contact shown in the detail view, if one is selected. */
  protected readonly selectedContact = computed(() =>
    this.contacts().find((contact) => contact.id === this.selectedId()),
  );

  /** The translation key of the overlay title for adding or editing a contact. */
  protected readonly overlayTitle = computed(() =>
    this.editedContact() ? 'contacts.editTitle' : 'contacts.addTitle',
  );

  /**
   * Asks for confirmation if the open overlay has unsaved changes.
   * @returns `true` if the page can be left, or a promise with the answer of the user.
   */
  canLeave(): boolean | Promise<boolean> {
    return this.overlay()?.canLeave() ?? true;
  }

  /**
   * Handles the shortcuts `n` to add, `e` to edit and `Delete` to delete a contact.
   * @param event The keydown event.
   */
  protected handleKeydown(event: KeyboardEvent): void {
    if (this.isOverlayOpen() || this.contactToDelete()) return;
    const shortcut = getShortcut(event);
    const contact = this.selectedContact();

    if (shortcut === 'n') this.openAddOverlay();
    else if (shortcut === 'e' && contact) this.openEditOverlay(contact);
    else if (shortcut === 'delete' && contact) this.contactToDelete.set(contact);
    else return;
    event.preventDefault();
  }

  /**
   * Shows the details of a contact and focuses the back button on mobile.
   * @param id The id of the selected contact.
   */
  protected selectContact(id: number): void {
    this.selectedId.set(id);
    this.focusAfterRender(() => this.backButton()?.nativeElement.focus());
  }

  /** Goes back to the contact list on mobile and focuses the contact shown before. */
  protected showList(): void {
    const id = this.selectedId();
    this.selectedId.set(undefined);
    if (id !== undefined) this.focusAfterRender(() => this.contactList().focusEntry(id));
  }

  /** Closes the overlay and focuses the back button on mobile. */
  protected closeOverlay(): void {
    this.isOverlayOpen.set(false);
    this.focusAfterRender(() => this.backButton()?.nativeElement.focus());
  }

  /** Clears the selection after the contact was deleted in the overlay. */
  protected handleDeleted(): void {
    this.selectedId.set(undefined);
    this.isOverlayOpen.set(false);
    this.focusAfterRender(() => this.contactList().focusAddButton());
  }

  /** Opens the overlay with an empty form. */
  protected openAddOverlay(): void {
    this.editedContact.set(undefined);
    this.isOverlayOpen.set(true);
  }

  /**
   * Opens the overlay with the data of an existing contact.
   * @param contact The contact to edit.
   */
  protected openEditOverlay(contact: Contact): void {
    this.editedContact.set(contact);
    this.isOverlayOpen.set(true);
  }

  /**
   * Selects the saved contact and closes the overlay.
   * @param contact The created or updated contact.
   */
  protected handleSaved(contact: Contact): void {
    this.selectedId.set(contact.id);
    this.closeOverlay();
  }

  /**
   * Closes the delete dialog and deletes the contact.
   * @param id The id of the contact to delete.
   */
  protected confirmDelete(id: number): void {
    this.contactToDelete.set(undefined);
    void this.deleteContact(id);
  }

  /**
   * Deletes a contact and clears the selection if that contact was open.
   * @param id The id of the contact to delete.
   */
  private async deleteContact(id: number): Promise<void> {
    const wasDeleted = await this.contactService.deleteContact(id);

    if (wasDeleted && this.selectedId() === id) {
      this.selectedId.set(undefined);
      this.focusAfterRender(() => this.contactList().focusAddButton());
    }
  }

  /**
   * Runs a focus call after the next render, when the target element exists.
   * @param focus The function that moves the focus.
   */
  private focusAfterRender(focus: () => void): void {
    afterNextRender(focus, { injector: this.injector });
  }
}
