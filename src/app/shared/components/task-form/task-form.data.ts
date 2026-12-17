export const TASK_MAX_LENGTHS = { title: 40, description: 250 };

/** The share of the maximum length from which the character counter is shown. */
export const COUNTER_THRESHOLD = 0.8;

export const TASK_ERROR_KEYS: Record<string, string> = {
  required: 'taskForm.required',
  dateFormat: 'taskForm.dateFormat',
  pastDate: 'taskForm.pastDate',
  maxlength: 'taskForm.maxLength',
};

export const NO_TASK_ERRORS = { title: '', description: '', dueDate: '' };

export type TaskErrorField = keyof typeof NO_TASK_ERRORS;
