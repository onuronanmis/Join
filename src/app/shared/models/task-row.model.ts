import { TaskCategory, TaskPriority, TaskStatus } from './task.model';

/** A row of the `subtasks` table. */
export interface SubtaskRow {
  id: number;
  title: string;
  is_done: boolean;
}

/** A row of the `task_assignees` table, which links a task to a contact. */
export interface TaskAssigneeRow {
  contact_id: number;
}

/** A row of the `tasks` table with its subtasks and assignees. */
export interface TaskRow {
  id: number;
  title: string;
  description: string | null;
  due_date: string;
  priority: TaskPriority;
  category: TaskCategory;
  status: TaskStatus;
  subtasks: SubtaskRow[];
  task_assignees: TaskAssigneeRow[];
}

/** The columns of the `tasks` table that can be saved, without id and relations. */
export type TaskColumns = Partial<Omit<TaskRow, 'id' | 'subtasks' | 'task_assignees'>>;
