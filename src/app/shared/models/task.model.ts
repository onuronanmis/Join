import { Subtask } from './subtask.model';

/** The board column a task is in. */
export type TaskStatus = 'todo' | 'in-progress' | 'await-feedback' | 'done';

/** How urgent a task is. */
export type TaskPriority = 'urgent' | 'medium' | 'low';

/** The kind of a task. */
export type TaskCategory = 'technical-task' | 'user-story';

/** A selectable value with its label, used for status, priority and category. */
export interface TaskOption<T> {
  value: T;
  /** The translation key of the label. */
  labelKey: string;
}

/** A task as the app uses it, with camelCase names and its relations. */
export interface Task {
  id: number;
  title: string;
  description?: string;
  /** The due date as `yyyy-mm-dd`. */
  dueDate: string;
  priority: TaskPriority;
  category: TaskCategory;
  status: TaskStatus;
  /** The ids of the assigned contacts. */
  assignedTo: number[];
  subtasks: Subtask[];
}
