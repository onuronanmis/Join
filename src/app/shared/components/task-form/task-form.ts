import {
  Component,
  Signal,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { map } from 'rxjs';
import { LanguageService } from '../../../core/services/language';
import { TaskService } from '../../../core/services/task.service';
import { Subtask } from '../../models/subtask.model';
import { Task, TaskCategory, TaskPriority, TaskStatus } from '../../models/task.model';
import { requiredTrimmed } from '../../validators/contact.validators';
import {
  dueDateFormatValidator,
  notPastDateValidator,
  parseDueDate,
  toDisplayDate,
  toIsoDate,
} from '../../validators/task.validators';
import { Button } from '../button/button';
import { FormError } from '../form-error/form-error';
import { UnsavedChanges } from '../overlay/unsaved-changes';
import { StableText } from '../stable-text/stable-text';
import { AssignedToSelect } from './components/assigned-to-select/assigned-to-select';
import { CategorySelect } from './components/category-select/category-select';
import { PrioritySelect } from './components/priority-select/priority-select';
import { SubtaskList } from './components/subtask-list/subtask-list';
import {
  COUNTER_THRESHOLD,
  NO_TASK_ERRORS,
  TASK_ERROR_KEYS,
  TASK_MAX_LENGTHS,
  TaskErrorField,
} from './task-form.data';

/** The form for creating a task, or for editing one if `task` is set. */
@Component({
  imports: [
    ReactiveFormsModule,
    Button,
    FormError,
    AssignedToSelect,
    CategorySelect,
    PrioritySelect,
    StableText,
    SubtaskList,
    TranslatePipe,
  ],
  providers: [{ provide: UnsavedChanges, useExisting: TaskForm }],
  selector: 'app-task-form',
  styleUrl: './task-form.scss',
  templateUrl: './task-form.html',
})
export class TaskForm implements UnsavedChanges {
  /** The task to edit, or `undefined` to create a new one. */
  readonly task = input<Task>();
  /** The status a new task starts with. */
  readonly status = input<TaskStatus>('todo');
  /** Whether the form is shown in an overlay, with a cancel button instead of a clear button. */
  readonly isOverlay = input(false);
  /** Emits after the task was saved. */
  readonly saved = output<void>();
  /** Emits when the form should be closed without saving. */
  readonly closed = output<void>();

  private readonly formBuilder = inject(FormBuilder).nonNullable;
  private readonly languageService = inject(LanguageService);
  private readonly taskService = inject(TaskService);

  protected readonly isSaving = this.taskService.isSaving;
  /** Whether the form edits an existing task instead of creating one. */
  protected readonly isEditMode = computed(() => !!this.task());

  protected readonly errors = signal(NO_TASK_ERRORS);
  protected readonly maxLengths = TASK_MAX_LENGTHS;
  protected readonly today = toIsoDate(new Date());

  protected readonly form = this.formBuilder.group({
    title: ['', [requiredTrimmed, Validators.maxLength(TASK_MAX_LENGTHS.title)]],
    description: ['', [Validators.maxLength(TASK_MAX_LENGTHS.description)]],
    dueDate: ['', [requiredTrimmed, dueDateFormatValidator, notPastDateValidator]],
    priority: ['medium' as TaskPriority],
    category: this.formBuilder.control<TaskCategory | null>(null, Validators.required),
    assignedTo: [[] as number[]],
    subtasks: [[] as Subtask[]],
  });

  private readonly titleLength = this.watchLength(this.form.controls.title);
  private readonly descriptionLength = this.watchLength(this.form.controls.description);

  /** The character counters of the text fields, shown once the text gets close to the limit. */
  protected readonly counters = computed(() => ({
    title: this.buildCounter(this.titleLength(), TASK_MAX_LENGTHS.title),
    description: this.buildCounter(this.descriptionLength(), TASK_MAX_LENGTHS.description),
  }));

  /** The id of the edited task, or `undefined` for a new one. */
  private readonly taskId = computed(() => this.task()?.id);
  private readonly subtaskList = viewChild(SubtaskList);
  /** The values the form started with, used to find unsaved changes. */
  private startValues = this.readValues();

  /** Fills the form only when another task is opened, so live updates never overwrite typing. */
  constructor() {
    effect(() => {
      this.taskId();
      const task = untracked(this.task);
      if (task) untracked(() => this.fillForm(task));
    });
  }

  /**
   * Updates the error message of a field. Runs on blur, so new messages never appear while typing.
   * @param field The name of the form field.
   */
  protected updateError(field: TaskErrorField): void {
    const errorKey = this.getErrorKey(this.form.controls[field].errors);
    this.errors.update((errors) => ({ ...errors, [field]: errorKey }));
  }

  /**
   * Returns the translation key for the first error of a field.
   * @param errors The errors of the form control.
   * @returns The translation key, or an empty string if the field is valid.
   */
  private getErrorKey(errors: ValidationErrors | null): string {
    if (!errors) return '';
    const [errorKey] = Object.keys(errors);
    return TASK_ERROR_KEYS[errorKey] ?? '';
  }

  /**
   * Removes the error message of a field as soon as the field is valid.
   * @param field The name of the form field.
   */
  protected clearError(field: TaskErrorField): void {
    if (this.form.controls[field].valid) this.updateError(field);
  }

  /**
   * Tracks the number of characters in a text field.
   * @param control The form control of the text field.
   * @returns A signal with the current length.
   */
  private watchLength(control: FormControl<string>): Signal<number> {
    return toSignal(control.valueChanges.pipe(map((value) => value.length)), { initialValue: 0 });
  }

  /**
   * Builds the counter of a text field once the text reaches 80 % of the limit.
   * @param length The current number of characters.
   * @param maxLength The maximum number of characters.
   * @returns The counter, or `null` while the text is far below the limit.
   */
  private buildCounter(
    length: number,
    maxLength: number,
  ): { length: number; maxLength: number; isOver: boolean } | null {
    if (length < maxLength * COUNTER_THRESHOLD) return null;
    return { length, maxLength, isOver: length > maxLength };
  }

  /**
   * Writes the date chosen in the calendar into the due date field.
   * @param isoDate The chosen date as yyyy-mm-dd.
   */
  protected applyPickedDate(isoDate: string): void {
    if (!isoDate) return;
    this.form.controls.dueDate.setValue(toDisplayDate(isoDate, this.languageService.language()));
    this.updateError('dueDate');
  }

  /**
   * Resets all fields to their start values and removes all error messages.
   */
  protected clearForm(): void {
    this.form.reset();
    this.startValues = this.readValues();
    this.errors.set(NO_TASK_ERRORS);
  }

  /**
   * Checks whether the form or a subtask field has unsaved changes.
   * @returns `true` if there are unsaved changes.
   */
  hasUnsavedChanges(): boolean {
    return this.readValues() !== this.startValues || !!this.subtaskList()?.hasPendingInput();
  }

  /**
   * Reads the form values as text, so they can be compared.
   * @returns The values as JSON.
   */
  private readValues(): string {
    return JSON.stringify(this.form.getRawValue());
  }

  /**
   * Saves the task and reports it to the parent when it worked.
   */
  protected async submitForm(): Promise<void> {
    if (this.form.invalid || this.isSaving()) return;
    this.subtaskList()?.savePendingInput();
    const savedTask = await this.saveTask();
    if (!savedTask) return;
    if (!this.isEditMode()) this.clearForm();
    this.saved.emit();
  }

  /**
   * Updates the task in edit mode, otherwise creates a new one.
   * @returns The saved task, or `null` if saving failed.
   */
  private saveTask(): Promise<Task | null> {
    const task = this.task();
    if (task) return this.taskService.updateTask(task.id, this.buildChanges());
    return this.taskService.createTask(this.buildTask());
  }

  /**
   * Builds the editable task values from the form.
   * @returns The values without id, category and status.
   */
  private buildChanges(): Omit<Task, 'id' | 'category' | 'status'> {
    const values = this.form.getRawValue();
    return {
      title: values.title.trim(),
      description: values.description.trim(),
      dueDate: toIsoDate(parseDueDate(values.dueDate) as Date),
      priority: values.priority,
      assignedTo: values.assignedTo,
      subtasks: values.subtasks,
    };
  }

  /**
   * Builds a new task from the form values.
   * @returns The task without an id.
   */
  private buildTask(): Omit<Task, 'id'> {
    const category = this.form.controls.category.value as TaskCategory;
    return { ...this.buildChanges(), category, status: this.status() };
  }

  /**
   * Fills the form with the task. Category is not editable and the old due date stays valid.
   * @param task The task to edit.
   */
  private fillForm(task: Task): void {
    const dueDate = toDisplayDate(task.dueDate, this.languageService.language());
    this.form.patchValue({ ...task, description: task.description ?? '', dueDate });
    this.form.controls.category.disable();
    this.form.controls.dueDate.setValidators([
      requiredTrimmed,
      dueDateFormatValidator,
      this.allowDate(dueDate),
    ]);
    this.form.controls.dueDate.updateValueAndValidity();
    this.startValues = this.readValues();
  }

  /**
   * Checks that the due date is not in the past, but accepts the given date.
   * @param allowedDate The date that is always valid, as shown in the form.
   * @returns The validator.
   */
  private allowDate(allowedDate: string): ValidatorFn {
    return (control) => (control.value === allowedDate ? null : notPastDateValidator(control));
  }
}
