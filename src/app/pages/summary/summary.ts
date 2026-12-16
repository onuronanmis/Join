import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth';
import { TaskService } from '../../core/services/task.service';
import { PageTitle } from '../../shared/components/page-title/page-title';
import { TaskStatus } from '../../shared/models/task.model';

const DEADLINE_FORMAT: Intl.DateTimeFormatOptions = {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
};

@Component({
  imports: [NgTemplateOutlet, PageTitle, RouterLink],
  selector: 'app-summary',
  styleUrl: './summary.scss',
  templateUrl: './summary.html',
})
export class Summary {
  private readonly tasks = inject(TaskService).tasks;
  private readonly authService = inject(AuthService);

  protected readonly isGuest = this.authService.isGuest;
  protected readonly userName = this.authService.userName;
  protected readonly greeting = this.getGreeting(new Date().getHours());
  protected readonly isIntroVisible = signal(this.authService.isFreshLogin());

  constructor() {
    this.authService.clearFreshLogin();
  }

  private readonly openTasks = computed(() =>
    this.tasks().filter((task) => task.status !== 'done'),
  );

  protected readonly statusTiles = computed(() => [
    { label: 'To-do', count: this.countByStatus('todo'), icon: '/assets/icons/summary_to_do.svg' },
    { label: 'Done', count: this.countByStatus('done'), icon: '/assets/icons/summary_done.svg' },
  ]);

  protected readonly smallTiles = computed(() => [
    { label: 'Tasks in Board', count: this.tasks().length },
    { label: 'Tasks In Progress', count: this.countByStatus('in-progress') },
    { label: 'Awaiting Feedback', count: this.countByStatus('await-feedback') },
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

  private getGreeting(hour: number): string {
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  }

  private countByStatus(status: TaskStatus): number {
    return this.tasks().filter((task) => task.status === status).length;
  }

  private formatDeadline(isoDate: string): string {
    const [year, month, day] = isoDate.split('-').map(Number);
    return new Date(year, month - 1, day).toLocaleDateString('en-US', DEADLINE_FORMAT);
  }
}
