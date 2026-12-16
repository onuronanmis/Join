import { TaskCategory, TaskOption, TaskPriority, TaskStatus } from './task.model';

export const MAX_VISIBLE_AVATARS = 3;

export const TASK_STATUSES: readonly TaskOption<TaskStatus>[] = [
  { value: 'todo', labelKey: 'taskStatus.todo' },
  { value: 'in-progress', labelKey: 'taskStatus.inProgress' },
  { value: 'await-feedback', labelKey: 'taskStatus.awaitFeedback' },
  { value: 'done', labelKey: 'taskStatus.done' },
];

export const PRIORITIES: readonly TaskOption<TaskPriority>[] = [
  { value: 'urgent', labelKey: 'taskPriority.urgent' },
  { value: 'medium', labelKey: 'taskPriority.medium' },
  { value: 'low', labelKey: 'taskPriority.low' },
];

export const CATEGORIES: readonly TaskOption<TaskCategory>[] = [
  { value: 'technical-task', labelKey: 'taskCategory.technicalTask' },
  { value: 'user-story', labelKey: 'taskCategory.userStory' },
];
