import { Subtask } from './subtask.model';

export type TaskStatus = 'todo' | 'in-progress' | 'await-feedback' | 'done';

export type TaskPriority = 'urgent' | 'medium' | 'low';

export type TaskCategory = 'technical-task' | 'user-story';

export interface TaskOption<T> {
  value: T;
  labelKey: string;
}

export interface Task {
  id: number;
  title: string;
  description?: string;
  dueDate: string;
  priority: TaskPriority;
  category: TaskCategory;
  status: TaskStatus;
  assignedTo: number[];
  subtasks: Subtask[];
}
