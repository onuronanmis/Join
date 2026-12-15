import { Task } from '../../shared/models/task.model';
import { toIsoDate } from '../../shared/validators/task.validators';

export function isOverdue(task: Task): boolean {
  return task.status !== 'done' && task.dueDate < toIsoDate(new Date());
}
