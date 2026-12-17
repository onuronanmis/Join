import { Component, ElementRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { startWith, switchMap } from 'rxjs';
import { ContactService } from '../../../../../core/services/contact.service';
import { MAX_VISIBLE_AVATARS } from '../../../../models/task.data';
import { Avatar } from '../../../avatar/avatar';

/** A dropdown with search that assigns contacts to a task. */
@Component({
  host: {
    '(document:click)': 'handleDocumentClick($event)',
    '(keydown.escape)': 'handleEscape($event)',
  },
  imports: [Avatar, TranslatePipe],
  selector: 'app-assigned-to-select',
  styleUrl: './assigned-to-select.scss',
  templateUrl: './assigned-to-select.html',
})
export class AssignedToSelect {
  private readonly contactService = inject(ContactService);
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly search = viewChild.required<ElementRef<HTMLInputElement>>('search');

  /** The form control with the ids of the assigned contacts. */
  readonly control = input.required<FormControl<number[]>>();

  protected readonly isOpen = signal(false);
  protected readonly searchTerm = signal('');

  private readonly sortedContacts = this.contactService.sortedContacts;
  protected readonly ownContactId = this.contactService.ownContactId;

  /** The contacts that match the search term. */
  protected readonly filteredContacts = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    return this.sortedContacts().filter((contact) => this.matchesSearch(contact.name, term));
  });

  /** The contact ids stored in the form control. */
  private readonly selectedIds = toSignal(
    toObservable(this.control).pipe(
      switchMap((control) => control.valueChanges.pipe(startWith(control.value))),
    ),
    { initialValue: [] },
  );

  /** The contacts assigned to the task. */
  private readonly selectedContacts = computed(() =>
    this.sortedContacts().filter((contact) => this.selectedIds().includes(contact.id)),
  );

  /** The assigned contacts whose avatars are shown below the field. */
  protected readonly visibleContacts = computed(() =>
    this.selectedContacts().slice(0, MAX_VISIBLE_AVATARS),
  );

  /** The number of assigned contacts without a visible avatar. */
  protected readonly hiddenCount = computed(() =>
    Math.max(this.selectedContacts().length - MAX_VISIBLE_AVATARS, 0),
  );

  /**
   * Closes the list when the click target lies outside the component.
   * @param event The document click event.
   */
  protected handleDocumentClick(event: MouseEvent): void {
    if (!this.isOpen() || this.elementRef.nativeElement.contains(event.target as Node)) {
      return;
    }
    this.closeList();
  }

  /**
   * Closes the open list without closing the overlay and focuses the search field.
   * @param event The Escape key event.
   */
  protected handleEscape(event: Event): void {
    if (!this.isOpen()) {
      return;
    }
    event.stopPropagation();
    this.closeList();
    this.search().nativeElement.focus();
  }

  /** Opens the contact list. */
  protected openList(): void {
    this.isOpen.set(true);
  }

  /** Opens or closes the contact list. */
  protected toggleList(): void {
    if (this.isOpen()) {
      this.closeList();
      return;
    }
    this.openList();
  }

  /**
   * Filters the contact list and opens it.
   * @param term The text from the search field.
   */
  protected handleSearch(term: string): void {
    this.searchTerm.set(term);
    this.openList();
  }

  /**
   * Checks whether a contact is assigned to the task.
   * @param id The id of the contact.
   * @returns `true` if the contact is assigned.
   */
  protected isSelected(id: number): boolean {
    return this.selectedIds().includes(id);
  }

  /**
   * Assigns a contact to the task or removes it.
   * @param id The id of the contact.
   */
  protected toggleContact(id: number): void {
    const ids = this.selectedIds();
    const nextIds = ids.includes(id) ? ids.filter((selectedId) => selectedId !== id) : [...ids, id];
    this.control().setValue(nextIds);
    this.control().markAsDirty();
  }

  /** Closes the contact list and clears the search term. */
  private closeList(): void {
    this.isOpen.set(false);
    this.searchTerm.set('');
  }

  /**
   * Checks whether the first name or another part of the name starts with the search term.
   * @param name The name of the contact.
   * @param term The search term in lowercase.
   * @returns `true` if the name matches.
   */
  private matchesSearch(name: string, term: string): boolean {
    const lowerName = name.toLowerCase();
    return lowerName.startsWith(term) || lowerName.includes(` ${term}`);
  }
}
