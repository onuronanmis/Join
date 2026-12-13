import {
  Component,
  ElementRef,
  computed,
  inject,
  input,
  output,
  viewChild,
  viewChildren,
} from '@angular/core';
import { AuthService } from '../../../../core/services/auth';
import { Avatar } from '../../../../shared/components/avatar/avatar';
import { Button } from '../../../../shared/components/button/button';
import { Contact } from '../../../../shared/models/contact.model';

@Component({
  imports: [Avatar, Button],
  selector: 'app-contact-list',
  styleUrl: './contact-list.scss',
  templateUrl: './contact-list.html',
})
export class ContactList {
  readonly contacts = input.required<Contact[]>();
  readonly selectedId = input<number>();
  readonly selected = output<number>();
  readonly addRequested = output<void>();

  private readonly addButton = viewChild.required('addButton', {
    read: ElementRef<HTMLButtonElement>,
  });
  private readonly entries = viewChildren<ElementRef<HTMLButtonElement>>('entry');
  private readonly userId = inject(AuthService).userId;

  /** The contacts grouped by initial letter. */
  protected readonly groups = computed(() => this.groupByInitial(this.contacts()));

  /**
   * Moves the focus to the list entry of a contact.
   * @param id The id of the contact.
   */
  focusEntry(id: number): void {
    const contacts = this.groups().flatMap((group) => group.contacts);
    const index = contacts.findIndex((contact) => contact.id === id);
    this.entries()[index]?.nativeElement.focus();
  }

  /** Moves the focus to the add contact button. */
  focusAddButton(): void {
    this.addButton().nativeElement.focus();
  }

  protected isOwnContact(contact: Contact): boolean {
    return !!contact.user_id && contact.user_id === this.userId();
  }

  /**
   * Groups contacts by the first letter of their name.
   * @param contacts The contacts to group.
   * @returns The groups in alphabetical order.
   */
  private groupByInitial(contacts: Contact[]): { letter: string; contacts: Contact[] }[] {
    const groups = new Map<string, Contact[]>();
    for (const contact of this.sortByName(contacts)) {
      const letter = contact.name.charAt(0).toUpperCase();
      groups.set(letter, [...(groups.get(letter) ?? []), contact]);
    }
    return [...groups].map(([letter, members]) => ({ letter, contacts: members }));
  }

  /**
   * Sorts contacts by name without changing the original list.
   * @param contacts The contacts to sort.
   * @returns A sorted copy of the list.
   */
  private sortByName(contacts: Contact[]): Contact[] {
    return [...contacts].sort((a, b) => a.name.localeCompare(b.name, 'de'));
  }
}
