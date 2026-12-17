import { Component, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { startWith, switchMap } from 'rxjs';
import { PRIORITIES } from '../../../../models/task.data';
import { TaskPriority } from '../../../../models/task.model';

/** The three buttons for the priority of a task. */
@Component({
  imports: [TranslatePipe],
  selector: 'app-priority-select',
  styleUrl: './priority-select.scss',
  templateUrl: './priority-select.html',
})
export class PrioritySelect {
  readonly control = input.required<FormControl<TaskPriority>>();

  protected readonly priorities = PRIORITIES;

  /** The currently selected priority, kept in sync with the form control. */
  protected readonly selectedValue = toSignal(
    toObservable(this.control).pipe(
      switchMap((control) => control.valueChanges.pipe(startWith(control.value))),
    ),
    { initialValue: 'medium' as TaskPriority },
  );

  /**
   * Stores the priority in the form control. A second click keeps it selected.
   * @param value The clicked priority.
   */
  protected selectPriority(value: TaskPriority): void {
    this.control().setValue(value);
    this.control().markAsDirty();
  }

  /**
   * Returns the icon of a priority, white when it is selected.
   * @param value The priority of the button.
   * @returns The absolute path of the icon.
   */
  protected getIconPath(value: TaskPriority): string {
    const isSelected = this.selectedValue() === value;
    return isSelected
      ? `/assets/icons/task_form_prio_${value}_white.svg`
      : `/assets/icons/shared_prio_${value}.svg`;
  }
}
