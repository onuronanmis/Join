import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { AuthService } from '../../core/services/auth';
import { LanguageService } from '../../core/services/language';
import { TaskService } from '../../core/services/task.service';
import { PageTitle } from '../../shared/components/page-title/page-title';
import { LanguageCode } from '../../shared/models/language.model';
import { TaskStatus } from '../../shared/models/task.model';

const DEADLINE_FORMAT: Intl.DateTimeFormatOptions = {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
};

const DATE_LOCALES: Record<LanguageCode, string> = {
  de: 'de-DE',
  en: 'en-US',
};

/** The start page after the login with a greeting and the key figures of the board. */
@Component({
  imports: [NgTemplateOutlet, PageTitle, RouterLink, TranslatePipe],
  selector: 'app-summary',
  styleUrl: './summary.scss',
  templateUrl: './summary.html',
})
export class Summary {
  private readonly tasks = inject(TaskService).tasks;
  private readonly authService = inject(AuthService);
  private readonly language = inject(LanguageService).language;

  protected readonly isGuest = this.authService.isGuest;
  protected readonly userName = this.authService.userName;
  protected readonly greetingKey = this.getGreetingKey(new Date().getHours());
  /** Whether the greeting is shown first, only right after the login. */
  protected readonly isIntroVisible = signal(this.authService.isFreshLogin());

  /** Clears the fresh login, so the greeting intro is shown only once. */
  constructor() {
    this.authService.clearFreshLogin();
  }

  /** All tasks that are not done. */
  private readonly openTasks = computed(() =>
    this.tasks().filter((task) => task.status !== 'done'),
  );

  /** The tiles for the tasks in to-do and done. */
  protected readonly statusTiles = computed(() => [
    { labelKey: 'summary.todo', count: this.countByStatus('todo'), iconClass: 'icon-to-do' },
    { labelKey: 'summary.done', count: this.countByStatus('done'), iconClass: 'icon-done' },
  ]);

  /** The tiles for all tasks, tasks in progress and tasks awaiting feedback. */
  protected readonly smallTiles = computed(() => [
    { labelKey: 'summary.tasksInBoard', count: this.tasks().length },
    { labelKey: 'summary.tasksInProgress', count: this.countByStatus('in-progress') },
    { labelKey: 'summary.awaitingFeedback', count: this.countByStatus('await-feedback') },
  ]);

  /** The number of open tasks with urgent priority. */
  protected readonly urgentCount = computed(
    () => this.openTasks().filter((task) => task.priority === 'urgent').length,
  );

  /** The earliest due date of all open tasks, or `null` if there are none. */
  protected readonly upcomingDeadline = computed(() => {
    const [nextDate] = this.openTasks()
      .map((task) => task.dueDate)
      .sort();
    return nextDate ? this.formatDeadline(nextDate) : null;
  });

  /** Hides the greeting intro. */
  protected hideIntro(): void {
    this.isIntroVisible.set(false);
  }

  /**
   * Picks the greeting for the time of day.
   * @param hour The hour from 0 to 23.
   * @returns The translation key of the greeting.
   */
  private getGreetingKey(hour: number): string {
    if (hour < 12) return 'summary.goodMorning';
    if (hour < 18) return 'summary.goodAfternoon';
    return 'summary.goodEvening';
  }

  /**
   * Counts the tasks in a column of the board.
   * @param status The status of the column.
   * @returns The number of tasks.
   */
  private countByStatus(status: TaskStatus): number {
    return this.tasks().filter((task) => task.status === status).length;
  }

  /**
   * Formats a due date in the current language, e.g. `October 16, 2026`.
   * @param isoDate The due date as `yyyy-mm-dd`.
   * @returns The formatted date.
   */
  private formatDeadline(isoDate: string): string {
    const [year, month, day] = isoDate.split('-').map(Number);
    const locale = DATE_LOCALES[this.language()];
    return new Date(year, month - 1, day).toLocaleDateString(locale, DEADLINE_FORMAT);
  }
}
