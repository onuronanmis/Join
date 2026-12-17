import {
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { CanLeave } from '../../../../core/guards/unsaved-changes';
import { ContactService } from '../../../../core/services/contact.service';
import { LanguageService } from '../../../../core/services/language';
import { Avatar } from '../../../../shared/components/avatar/avatar';
import { ConfirmDialog } from '../../../../shared/components/confirm-dialog/confirm-dialog';
import { Overlay } from '../../../../shared/components/overlay/overlay';
import { TaskForm } from '../../../../shared/components/task-form/task-form';
import { getShortcut } from '../../../../shared/keyboard';
import { CATEGORIES, MAX_VISIBLE_AVATARS, PRIORITIES } from '../../../../shared/models/task.data';
import { Task } from '../../../../shared/models/task.model';
import { toDisplayDate } from '../../../../shared/validators/task.validators';
import { TaskService } from '../../../../core/services/task.service';
import { isOverdue } from '../../overdue';

/** The overlay that shows a task and lets the user edit or delete it. */
@Component({
  host: {
    '(document:click)': 'handleDocumentClick($event)',
    '(document:keydown)': 'handleKeydown($event)',
    '(keydown.escape)': 'handleEscape($event)',
  },
  imports: [Avatar, ConfirmDialog, Overlay, TaskForm, TranslatePipe],
  selector: 'app-task-detail',
  styleUrl: './task-detail.scss',
  templateUrl: './task-detail.html',
})
export class TaskDetail implements CanLeave {
  readonly task = input.required<Task>();
  readonly closed = output<void>();

  private readonly contactService = inject(ContactService);
  private readonly languageService = inject(LanguageService);
  private readonly taskService = inject(TaskService);
  protected readonly ownContactId = this.contactService.ownContactId;
  protected readonly isSaving = this.taskService.isSaving;
  protected readonly isEditing = signal(false);
  protected readonly isContactsOpen = signal(false);
  protected readonly isDeleteConfirmOpen = signal(false);
  private readonly contactsSelect = viewChild<ElementRef<HTMLElement>>('contactsSelect');
  private readonly contactsList = viewChild<ElementRef<HTMLElement>>('contactsList');
  private readonly overlay = viewChild.required(Overlay);

  /** The translation key of the task category. */
  protected readonly categoryLabelKey = computed(
    () =>
      CATEGORIES.find(({ value }) => value === this.task().category)?.labelKey ??
      this.task().category,
  );

  /** The translation key of the task priority. */
  protected readonly priorityLabelKey = computed(
    () =>
      PRIORITIES.find(({ value }) => value === this.task().priority)?.labelKey ??
      this.task().priority,
  );

  /** The due date as `dd/mm/yyyy`, in German as `dd.mm.yyyy`. */
  protected readonly formattedDueDate = computed(() =>
    toDisplayDate(this.task().dueDate, this.languageService.language()),
  );

  /** Whether the due date has passed and the task is not done. */
  protected readonly isOverdue = computed(() => isOverdue(this.task()));

  /** The contacts assigned to the task. */
  protected readonly assignedContacts = computed(() =>
    this.contactService
      .sortedContacts()
      .filter((contact) => this.task().assignedTo.includes(contact.id)),
  );

  /** The only assigned contact, or `null` if there are none or several. */
  protected readonly soleContact = computed(() => {
    const contacts = this.assignedContacts();
    return contacts.length === 1 ? contacts[0] : null;
  });

  /** The assigned contacts that get an avatar in the collapsed list. */
  protected readonly visibleContacts = computed(() =>
    this.assignedContacts().slice(0, MAX_VISIBLE_AVATARS),
  );

  /** The number of assigned contacts behind the `+n` badge. */
  protected readonly hiddenCount = computed(() =>
    Math.max(this.assignedContacts().length - MAX_VISIBLE_AVATARS, 0),
  );

  /** Scrolls the contact field up if its opened list needs more room. */
  constructor() {
    effect(() => {
      if (!this.contactsList()) return;
      this.contactsSelect()?.nativeElement.scrollIntoView({ block: 'nearest' });
    });
  }

  /**
   * Asks for confirmation if the edit form has unsaved changes.
   * @returns `true` if the page can be left, or a promise with the answer of the user.
   */
  canLeave(): boolean | Promise<boolean> {
    return this.overlay().canLeave();
  }

  /**
   * Handles the shortcuts `e` to edit and `Delete` to delete the task.
   * @param event The keydown event.
   */
  protected handleKeydown(event: KeyboardEvent): void {
    if (this.isEditing() || this.isDeleteConfirmOpen() || this.isSaving()) return;
    const shortcut = getShortcut(event);

    if (shortcut === 'e') this.isEditing.set(true);
    else if (shortcut === 'delete') this.isDeleteConfirmOpen.set(true);
    else return;
    event.preventDefault();
  }

  /** Opens or closes the list of assigned contacts. */
  protected toggleContacts(): void {
    this.isContactsOpen.update((isOpen) => !isOpen);
  }

  /**
   * Closes the contact list when the user clicks outside of it.
   * @param event The click on the document.
   */
  protected handleDocumentClick(event: MouseEvent): void {
    const select = this.contactsSelect()?.nativeElement;
    if (!this.isContactsOpen() || select?.contains(event.target as Node)) return;
    this.isContactsOpen.set(false);
  }

  /**
   * Closes the open contact list without closing the overlay.
   * @param event The Escape key event.
   */
  protected handleEscape(event: Event): void {
    if (!this.isContactsOpen()) return;
    event.stopPropagation();
    this.isContactsOpen.set(false);
  }

  /**
   * Marks a subtask as done or not done.
   * @param subtaskId The id of the subtask, `undefined` for unsaved subtasks.
   */
  protected toggleSubtask(subtaskId: number | undefined): void {
    if (subtaskId === undefined) return;
    void this.taskService.toggleSubtask(this.task().id, subtaskId);
  }

  /** Deletes the task and closes the overlay if that worked. */
  protected async deleteTask(): Promise<void> {
    this.isDeleteConfirmOpen.set(false);
    const deleted = await this.taskService.deleteTask(this.task().id);
    if (deleted) this.closed.emit();
  }
}
