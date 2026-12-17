import { CdkDrag, CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, DestroyRef, computed, inject, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { TaskService } from '../../../../core/services/task.service';
import { PRIORITIES } from '../../../../shared/models/task.data';
import { Task, TaskOption, TaskStatus } from '../../../../shared/models/task.model';
import { TaskCard } from '../task-card/task-card';

/** The delay in ms before dragging starts. On touch it keeps scrolling possible. */
const DRAG_DELAY = { mouse: 0, touch: 250 };

/** A board column with its task cards, which can be dragged into other columns. */
@Component({
  standalone: true,
  imports: [CdkDrag, CdkDropList, TaskCard, TranslatePipe],
  selector: 'app-board-column',
  styleUrl: './board-column.scss',
  templateUrl: './board-column.html',
})
export class BoardColumn {
  protected readonly taskService = inject(TaskService);

  /** The status and the label of the column. */
  readonly column = input.required<TaskOption<TaskStatus>>();
  readonly tasks = input.required<readonly Task[]>();
  /** The tasks whose cards glide to their new column. */
  readonly glidingTaskIds = input.required<readonly number[]>();
  /** Emits when the add button of the column is clicked. */
  readonly addRequested = output<void>();
  /** Emits the id of the clicked task. */
  readonly taskSelected = output<number>();
  protected readonly dragDelay = DRAG_DELAY;

  /** Whether the tasks are still loading. */
  protected readonly isLoading = computed(() => this.taskService.loadState() === 'loading');

  /** The sort position of every task, used as CSS `order` of its card. */
  protected readonly taskOrder = computed(() => {
    const sorted = [...this.taskService.tasks()].sort((a, b) => this.compareTasks(a, b));
    return new Map(sorted.map((task, index) => [task.id, index]));
  });

  /** Resumes live updates when the column is removed, in case a card was still being dragged. */
  constructor() {
    inject(DestroyRef).onDestroy(() => this.taskService.resumeUpdates());
  }

  /**
   * Moves a dropped task into this column.
   * @param event The drop event with the dragged task.
   */
  protected async moveTask({ item }: CdkDragDrop<unknown, unknown, Task>): Promise<void> {
    await this.taskService.updateStatus(item.data.id, this.column().value);
    this.taskService.resumeUpdates();
  }

  /**
   * Sorts tasks by due date, then by priority, then by id.
   * @param a The first task.
   * @param b The second task.
   * @returns A negative number if `a` comes first, a positive number if `b` comes first.
   */
  private compareTasks(a: Task, b: Task): number {
    return (
      a.dueDate.localeCompare(b.dueDate) ||
      this.getPriorityRank(a) - this.getPriorityRank(b) ||
      a.id - b.id
    );
  }

  /**
   * Returns the position of the task priority, with urgent first.
   * @param task The task to rank.
   * @returns The index of the priority in `PRIORITIES`.
   */
  private getPriorityRank(task: Task): number {
    return PRIORITIES.findIndex(({ value }) => value === task.priority);
  }
}
