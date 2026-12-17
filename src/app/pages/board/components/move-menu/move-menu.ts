import { Component, computed, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { TASK_STATUSES } from '../../../../shared/models/task.data';
import { TaskStatus } from '../../../../shared/models/task.model';

/** The menu that moves a task to another column without dragging. */
@Component({
  imports: [TranslatePipe],
  selector: 'app-move-menu',
  styleUrl: './move-menu.scss',
  templateUrl: './move-menu.html',
})
export class MoveMenu {
  /** The current status of the task. */
  readonly status = input.required<TaskStatus>();
  /** Emits the status of the chosen column. */
  readonly moved = output<TaskStatus>();

  /** All other columns, each with the arrow direction it lies in. */
  protected readonly targets = computed(() => {
    const currentIndex = TASK_STATUSES.findIndex(({ value }) => value === this.status());

    return TASK_STATUSES.map((option, index) => ({
      ...option,
      direction: index < currentIndex ? 'up' : 'down',
    })).filter(({ value }) => value !== this.status());
  });
}
