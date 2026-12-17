import { Component, ElementRef, input, output, signal, viewChild } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Avatar } from '../../../../shared/components/avatar/avatar';
import { Contact } from '../../../../shared/models/contact.model';

/** The details of the selected contact with the actions to edit and delete it. */
@Component({
  host: {
    '(document:click)': 'closeMenu()',
    '(document:keydown.escape)': 'handleEscape()',
  },
  imports: [Avatar, TranslatePipe],
  selector: 'app-contact-detail',
  styleUrl: './contact-detail.scss',
  templateUrl: './contact-detail.html',
})
export class ContactDetail {
  readonly contact = input.required<Contact>();
  /** Emits when the contact should be edited. */
  readonly editRequested = output<void>();
  /** Emits when the contact should be deleted, before the user has confirmed it. */
  readonly deleteRequested = output<void>();

  protected readonly isMenuOpen = signal(false);

  private readonly optionsButton =
    viewChild.required<ElementRef<HTMLButtonElement>>('optionsButton');

  /**
   * Opens or closes the mobile options menu.
   * @param event The click event, stopped so that the document click does not close the menu again.
   */
  protected toggleMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.isMenuOpen.update((isOpen) => !isOpen);
  }

  /** Closes the mobile options menu. */
  protected closeMenu(): void {
    this.isMenuOpen.set(false);
  }

  /** Closes the options menu, focuses the options button and asks to delete the contact. */
  protected requestDeleteFromMenu(): void {
    this.closeMenu();
    this.optionsButton().nativeElement.focus();
    this.deleteRequested.emit();
  }

  /** Closes the open options menu and moves the focus back to the options button. */
  protected handleEscape(): void {
    if (!this.isMenuOpen()) return;
    this.closeMenu();
    this.optionsButton().nativeElement.focus();
  }
}
