import { Subtask } from '../../shared/models/subtask.model';
import { SubtaskRow, TaskColumns, TaskRow } from '../../shared/models/task-row.model';
import { Task } from '../../shared/models/task.model';

/**
 * Converts task fields into database columns and trims the texts.
 * @param task The task fields to save.
 * @returns The columns of the tasks table.
 */
export function formatTaskColumns(task: Partial<Omit<Task, 'id'>>): TaskColumns {
  return {
    title: task.title?.trim(),
    description: task.description?.trim(),
    due_date: task.dueDate,
    priority: task.priority,
    category: task.category,
    status: task.status,
  };
}

/**
 * Converts a database row into a task.
 * @param row The row with its subtasks and assignees.
 * @returns The task for the app.
 */
export function formatTask(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? undefined,
    dueDate: row.due_date,
    priority: row.priority,
    category: row.category,
    status: row.status,
    assignedTo: row.task_assignees.map((assignee) => assignee.contact_id),
    subtasks: row.subtasks.map((subtask) => formatSubtask(subtask)),
  };
}

/**
 * Converts a subtask row into a subtask.
 * @param row The row of the subtasks table.
 * @returns The subtask for the app.
 */
function formatSubtask(row: SubtaskRow): Subtask {
  return { id: row.id, title: row.title, isDone: row.is_done };
}
