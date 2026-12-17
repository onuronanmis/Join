import { Component, ElementRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ContactService } from '../../../../core/services/contact.service';
import { TaskService } from '../../../../core/services/task.service';
import { Avatar } from '../../../../shared/components/avatar/avatar';
import { CATEGORIES, MAX_VISIBLE_AVATARS, PRIORITIES } from '../../../../shared/models/task.data';
import { Task, TaskStatus } from '../../../../shared/models/task.model';
import { MoveMenu } from '../move-menu/move-menu';
import { isOverdue } from '../../overdue';

/** A task card on the board with category, subtask progress, assignees and priority. */
@Component({
  host: {
    '(click)': 'closeMoveMenu()',
    '(document:pointerdown)': 'handleDocumentPointerDown($event)',
    '(document:keydown.escape)': 'handleEscape()',
  },
  imports: [Avatar, MoveMenu, TranslatePipe],
  selector: 'app-task-card',
  styleUrl: './task-card.scss',
  templateUrl: './task-card.html',
})
export class TaskCard {
  readonly task = input.required<Task>();

  private readonly contacts = inject(ContactService).contacts;
  private readonly taskService = inject(TaskService);
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly moveButton = viewChild.required<ElementRef<HTMLButtonElement>>('moveButton');

  protected readonly isMoveMenuOpen = signal(false);

  /** The translation key of the task category. */
  protected readonly categoryLabelKey = computed(
    () =>
      CATEGORIES.find((category) => category.value === this.task().category)?.labelKey ??
      this.task().category,
  );

  /** The translation key of the task priority, used in the alt text of the priority icon. */
  protected readonly priorityLabelKey = computed(
    () =>
      PRIORITIES.find((priority) => priority.value === this.task().priority)?.labelKey ??
      this.task().priority,
  );

  /** The contacts assigned to the task. */
  protected readonly assignedContacts = computed(() =>
    this.contacts().filter((contact) => this.task().assignedTo.includes(contact.id)),
  );

  /** The assigned contacts that get an avatar on the card. */
  protected readonly visibleContacts = computed(() =>
    this.assignedContacts().slice(0, MAX_VISIBLE_AVATARS),
  );

  /** The number of assigned contacts behind the `+n` badge. */
  protected readonly hiddenCount = computed(() =>
    Math.max(this.assignedContacts().length - MAX_VISIBLE_AVATARS, 0),
  );

  /** The number of finished subtasks. */
  protected readonly doneCount = computed(
    () => this.task().subtasks.filter((subtask) => subtask.isDone).length,
  );

  /** Whether the due date has passed and the task is not done. */
  protected readonly isOverdue = computed(() => isOverdue(this.task()));

  /**
   * Opens or closes the move menu without opening the task detail.
   * @param event The click on the move button.
   */
  protected toggleMoveMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.isMoveMenuOpen.update((isOpen) => !isOpen);
  }

  /**
   * Closes the move menu and moves the task to another column.
   * @param status The status of the target column.
   */
  protected moveTask(status: TaskStatus): void {
    this.closeMoveMenu();
    void this.taskService.updateStatus(this.task().id, status);
  }

  /** Closes the move menu. */
  protected closeMoveMenu(): void {
    this.isMoveMenuOpen.set(false);
  }

  /** Closes the open move menu and moves the focus back to the move button. */
  protected handleEscape(): void {
    if (!this.isMoveMenuOpen()) return;
    this.closeMoveMenu();
    this.moveButton().nativeElement.focus();
  }

  /**
   * Closes the move menu when the pointer goes down outside the card.
   * @param event The pointer event on the document.
   */
  protected handleDocumentPointerDown(event: PointerEvent): void {
    if (this.elementRef.nativeElement.contains(event.target as Node)) return;
    this.closeMoveMenu();
  }
}
