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
  protected readonly isIntroVisible = signal(this.authService.isFreshLogin());

  constructor() {
    this.authService.clearFreshLogin();
  }

  private readonly openTasks = computed(() =>
    this.tasks().filter((task) => task.status !== 'done'),
  );

  protected readonly statusTiles = computed(() => [
    { labelKey: 'summary.todo', count: this.countByStatus('todo'), iconClass: 'icon-to-do' },
    { labelKey: 'summary.done', count: this.countByStatus('done'), iconClass: 'icon-done' },
  ]);

  protected readonly smallTiles = computed(() => [
    { labelKey: 'summary.tasksInBoard', count: this.tasks().length },
    { labelKey: 'summary.tasksInProgress', count: this.countByStatus('in-progress') },
    { labelKey: 'summary.awaitingFeedback', count: this.countByStatus('await-feedback') },
  ]);

  protected readonly urgentCount = computed(
    () => this.openTasks().filter((task) => task.priority === 'urgent').length,
  );

  protected readonly upcomingDeadline = computed(() => {
    const [nextDate] = this.openTasks()
      .map((task) => task.dueDate)
      .sort();
    return nextDate ? this.formatDeadline(nextDate) : null;
  });

  protected hideIntro(): void {
    this.isIntroVisible.set(false);
  }

  private getGreetingKey(hour: number): string {
    if (hour < 12) return 'summary.goodMorning';
    if (hour < 18) return 'summary.goodAfternoon';
    return 'summary.goodEvening';
  }

  private countByStatus(status: TaskStatus): number {
    return this.tasks().filter((task) => task.status === status).length;
  }

  private formatDeadline(isoDate: string): string {
    const [year, month, day] = isoDate.split('-').map(Number);
    const locale = DATE_LOCALES[this.language()];
    return new Date(year, month - 1, day).toLocaleDateString(locale, DEADLINE_FORMAT);
  }
}
