import { CdkDropListGroup } from '@angular/cdk/drag-drop';
import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { CanLeave } from '../../core/guards/unsaved-changes';
import { CardMotionService } from '../../core/services/card-motion';
import { TaskService } from '../../core/services/task.service';
import { Button } from '../../shared/components/button/button';
import { Overlay } from '../../shared/components/overlay/overlay';
import { TaskForm } from '../../shared/components/task-form/task-form';
import { getShortcut } from '../../shared/keyboard';
import { TASK_STATUSES } from '../../shared/models/task.data';
import { Task, TaskStatus } from '../../shared/models/task.model';
import { BoardColumn } from './components/board-column/board-column';
import { TaskDetail } from './components/task-detail/task-detail';
const BELOW_DESKTOP = '(width < 1024px)';

/** The Kanban board with search, task columns and the overlays for adding and showing tasks. */
@Component({
  host: { '(document:keydown)': 'handleKeydown($event)' },
  imports: [BoardColumn, Button, CdkDropListGroup, Overlay, TaskForm, TaskDetail, TranslatePipe],
  selector: 'app-board',
  styleUrl: './board.scss',
  templateUrl: './board.html',
})
export class Board implements CanLeave {
  private readonly router = inject(Router);
  private readonly taskService = inject(TaskService);
  private readonly movedTaskIds = inject(CardMotionService).movedTaskIds;
  private readonly tasks = this.taskService.tasks;
  private readonly loadState = this.taskService.loadState;
  private readonly belowDesktop = toSignal(inject(BreakpointObserver).observe(BELOW_DESKTOP));
  private readonly addTaskOverlay = viewChild(Overlay);
  private readonly taskDetail = viewChild(TaskDetail);
  private readonly searchInput = viewChild.required<ElementRef<HTMLInputElement>>('search');

  /** Whether the viewport is narrower than the desktop breakpoint. */
  protected readonly isBelowDesktop = computed(() => this.belowDesktop()?.matches ?? false);

  /** The status for a new task. The add task overlay is open while it is set. */
  protected readonly newTaskStatus = signal<TaskStatus | undefined>(undefined);

  protected readonly searchTerm = signal('');

  /** The id of the task in the detail overlay, if one is open. */
  protected readonly selectedTaskId = signal<number | undefined>(undefined);

  /** The task shown in the detail overlay, if one is selected. */
  protected readonly selectedTask = computed(() =>
    this.tasks().find((task) => task.id === this.selectedTaskId()),
  );

  /** Whether the add task overlay or the detail overlay is open. */
  private readonly isOverlayOpen = computed(() => !!this.newTaskStatus() || !!this.selectedTask());

  /** The tasks whose cards glide to a new column. Empty while an overlay is open. */
  protected readonly glidingTaskIds = computed(() =>
    this.isOverlayOpen() ? [] : this.movedTaskIds(),
  );

  /** The tasks whose title or description contains the search term. */
  private readonly filteredTasks = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    return this.tasks().filter((task) => this.matchesSearch(task, term));
  });

  /** Whether a search term is entered but no task matches it. */
  protected readonly hasNoResults = computed(
    () =>
      this.loadState() !== 'loading' &&
      this.searchTerm().trim() !== '' &&
      this.filteredTasks().length === 0,
  );

  /** Whether loading failed and there are no tasks to show. */
  protected readonly hasLoadError = computed(
    () => this.loadState() === 'error' && this.tasks().length === 0,
  );

  /** The board columns, each with its filtered tasks. */
  protected readonly columns = computed(() =>
    TASK_STATUSES.map((status) => ({
      ...status,
      tasks: this.filteredTasks().filter((task) => task.status === status.value),
    })),
  );

  /**
   * Asks for confirmation if the open overlay has unsaved changes.
   * @returns `true` if the page can be left, or a promise with the answer of the user.
   */
  canLeave(): boolean | Promise<boolean> {
    return (this.taskDetail() ?? this.addTaskOverlay())?.canLeave() ?? true;
  }

  /**
   * Handles the shortcuts `n` for a new task and `/` or `Ctrl + K` for the search.
   * @param event The keydown event.
   */
  protected handleKeydown(event: KeyboardEvent): void {
    if (this.isOverlayOpen()) return;
    const shortcut = getShortcut(event);

    if (shortcut === 'n') this.openAddTask('todo');
    else if (shortcut === '/' || shortcut === 'ctrl+k') this.focusSearch();
    else return;
    event.preventDefault();
  }

  /** Focuses the search field and selects its text. */
  private focusSearch(): void {
    const input = this.searchInput().nativeElement;
    input.focus();
    input.select();
  }

  /**
   * Clears the search, or leaves the field if it is already empty.
   * @param input The search field.
   */
  protected handleSearchEscape(input: HTMLInputElement): void {
    if (!input.value) return input.blur();
    input.value = '';
    this.searchTerm.set('');
  }

  /**
   * Opens the add task overlay, or the add task page on smaller screens.
   * @param status The status the new task starts with.
   */
  protected openAddTask(status: TaskStatus): void {
    if (this.isBelowDesktop()) {
      void this.router.navigate(['/add-task'], { queryParams: { status } });
      return;
    }
    this.newTaskStatus.set(status);
  }

  /** Loads the tasks again after loading failed. */
  protected retryLoading(): void {
    void this.taskService.startLoading();
  }

  /**
   * Checks whether the title or description of a task contains the search term.
   * @param task The task to check.
   * @param term The search term in lowercase.
   * @returns `true` if the task matches.
   */
  private matchesSearch(task: Task, term: string): boolean {
    const description = task.description ?? '';
    return task.title.toLowerCase().includes(term) || description.toLowerCase().includes(term);
  }
}
