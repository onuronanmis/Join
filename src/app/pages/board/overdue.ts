import { Task } from '../../shared/models/task.model';
import { toIsoDate } from '../../shared/validators/task.validators';

/**
 * Checks whether a task is overdue. A task that is due today is not.
 * @param task The task to check.
 * @returns `true` if the due date has passed and the task is not done.
 */
export function isOverdue(task: Task): boolean {
  return task.status !== 'done' && task.dueDate < toIsoDate(new Date());
}
