import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { CanLeave } from '../../core/guards/unsaved-changes';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { TaskForm } from '../../shared/components/task-form/task-form';
import { TASK_STATUSES } from '../../shared/models/task.data';
import { TaskStatus } from '../../shared/models/task.model';

/** The page for creating a task. It asks before unsaved changes are lost. */
@Component({
  imports: [ConfirmDialog, TaskForm, TranslatePipe],
  selector: 'app-add-task',
  styleUrl: './add-task.scss',
  templateUrl: './add-task.html',
})
export class AddTask implements CanLeave {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly queryParams = toSignal(this.route.queryParamMap);
  private readonly taskForm = viewChild.required(TaskForm);
  /** Answers the promise of `canLeave` once the user has decided. */
  private resolveLeave?: (canLeave: boolean) => void;

  protected readonly isLeaveConfirmOpen = signal(false);

  /** The status from the query parameter, or `todo` if it is missing or invalid. */
  protected readonly status = computed(() => {
    const value = this.queryParams()?.get('status');
    const isValidStatus = TASK_STATUSES.some((status) => status.value === value);
    return isValidStatus ? (value as TaskStatus) : 'todo';
  });

  /**
   * Opens the board after the task was saved.
   */
  protected openBoard(): void {
    this.router.navigate(['/board']);
  }

  /**
   * Asks for confirmation if the form has unsaved changes.
   * @returns `true` if the page can be left, or a promise with the answer of the user.
   */
  canLeave(): boolean | Promise<boolean> {
    if (!this.taskForm().hasUnsavedChanges()) return true;
    this.isLeaveConfirmOpen.set(true);
    return new Promise((resolve) => (this.resolveLeave = resolve));
  }

  /**
   * Closes the confirmation and passes the answer on.
   * @param canLeave `true` if the changes may be discarded.
   */
  protected answerLeave(canLeave: boolean): void {
    this.isLeaveConfirmOpen.set(false);
    this.resolveLeave?.(canLeave);
  }
}
