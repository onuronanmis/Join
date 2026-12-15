import { Service, effect, inject, signal } from '@angular/core';
import { RealtimeChannel } from '@supabase/supabase-js';
import { Subtask } from '../../shared/models/subtask.model';
import { SubtaskRow, TaskColumns, TaskRow } from '../../shared/models/task-row.model';
import { Task, TaskStatus } from '../../shared/models/task.model';
import { AuthService } from './auth';
import { SupabaseService } from './supabase';
import { ToastService } from './toast';

const TASK_SELECT = '*, subtasks(*), task_assignees(contact_id)';
const TASK_TABLES = ['tasks', 'subtasks', 'task_assignees'];
const RELOAD_DELAY_MS = 300;

@Service()
export class TaskService {
  private readonly supabase = inject(SupabaseService).client;
  private readonly toastService = inject(ToastService);
  private readonly authService = inject(AuthService);

  readonly tasks = signal<Task[]>([]);
  readonly isSaving = signal(false);

  private reloadTimer?: ReturnType<typeof setTimeout>;

  private readonly liveUpdates = effect((onCleanup) => {
    if (!this.authService.userId()) return;
    const channel = this.subscribeToChanges();
    onCleanup(() => {
      clearTimeout(this.reloadTimer);
      void this.supabase.removeChannel(channel);
    });
  });

  /** Loads all tasks once the session is known and again whenever the user changes. */
  constructor() {
    effect(() => {
      if (!this.authService.isReady()) return;
      this.authService.userId();
      void this.loadTasks();
    });
  }

  /** Loads all tasks from Supabase and shows an error toast if that fails. */
  async loadTasks(): Promise<void> {
    try {
      this.tasks.set(await this.fetchTasks());
    } catch {
      this.showError();
    }
  }

  /**
   * Creates a task with its subtasks and assignees and adds it to the board.
   * @param task The task from the form.
   * @returns The created task, or `null` if saving failed.
   */
  async createTask(task: Omit<Task, 'id'>): Promise<Task | null> {
    return this.runSaving(async () => {
      const id = await this.insertTask(task);
      const created = await this.completeNewTask(id, task);
      this.upsertTask(created);
      this.toastService.showToast('Task added to board', '/assets/icons/navbar_board.svg');
      return created;
    }, null);
  }

  /**
   * Saves the changes of a task and replaces it on the board.
   * @param id The id of the task to update.
   * @param changes The changed fields, including subtasks and assignees.
   * @returns The updated task, or `null` if saving failed.
   */
  async updateTask(id: number, changes: Partial<Omit<Task, 'id'>>): Promise<Task | null> {
    return this.runSaving(async () => {
      await this.saveTaskChanges(id, changes);
      await this.saveRelations(id, changes);
      const updated = await this.fetchTask(id);
      this.patchTask(id, updated);
      this.toastService.showToast('Task updated');
      return updated;
    }, null);
  }

  /**
   * Moves a task to another column at once and undoes the move if saving fails.
   * @param id The id of the task to move.
   * @param status The status of the target column.
   */
  async updateStatus(id: number, status: TaskStatus): Promise<void> {
    const previous = this.getTask(id)?.status;
    if (!previous || previous === status) return;

    this.patchTask(id, { status });
    await this.saveOrUndo(
      () => this.saveStatus(id, status),
      () => this.patchTask(id, { status: previous }),
    );
  }

  /**
   * Marks a subtask as done or not done at once and undoes it if saving fails.
   * @param taskId The id of the task the subtask belongs to.
   * @param subtaskId The id of the subtask.
   */
  async toggleSubtask(taskId: number, subtaskId: number): Promise<void> {
    const subtask = this.getTask(taskId)?.subtasks.find(({ id }) => id === subtaskId);
    if (!subtask) return;

    const isDone = !subtask.isDone;
    this.setSubtaskDone(taskId, subtaskId, isDone);
    await this.saveOrUndo(
      () => this.saveSubtaskDone(subtaskId, isDone),
      () => this.setSubtaskDone(taskId, subtaskId, !isDone),
    );
  }

  /**
   * Deletes a task and removes it from the board.
   * @param id The id of the task to delete.
   * @returns `true` if the task was deleted, otherwise `false`.
   */
  async deleteTask(id: number): Promise<boolean> {
    return this.runSaving<boolean>(async () => {
      await this.removeTask(id);
      this.tasks.update((tasks) => tasks.filter((task) => task.id !== id));
      this.toastService.showToast('Task deleted');
      return true;
    }, false);
  }

  /**
   * Removes a deleted contact from all tasks on the board.
   * @param contactId The id of the deleted contact.
   */
  removeAssignee(contactId: number): void {
    this.tasks.update((tasks) =>
      tasks.map((task) => ({
        ...task,
        assignedTo: task.assignedTo.filter((id) => id !== contactId),
      })),
    );
  }

  /** Finds a task on the board by its id. */
  private getTask(id: number): Task | undefined {
    return this.tasks().find((task) => task.id === id);
  }

  private subscribeToChanges(): RealtimeChannel {
    const channel = this.supabase.channel('task-changes');
    for (const table of TASK_TABLES) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, () =>
        this.scheduleReload(),
      );
    }
    return channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') this.scheduleReload();
    });
  }

  private scheduleReload(): void {
    clearTimeout(this.reloadTimer);
    this.reloadTimer = setTimeout(() => void this.loadTasks(), RELOAD_DELAY_MS);
  }

  private upsertTask(changed: Task): void {
    this.tasks.update((tasks) =>
      tasks.some((task) => task.id === changed.id)
        ? tasks.map((task) => (task.id === changed.id ? changed : task))
        : [...tasks, changed],
    );
  }

  /** Merges changes into a task on the board. */
  private patchTask(id: number, changes: Partial<Task>): void {
    this.tasks.update((tasks) =>
      tasks.map((task) => (task.id === id ? { ...task, ...changes } : task)),
    );
  }

  /** Sets the done state of a subtask on the board. */
  private setSubtaskDone(taskId: number, subtaskId: number, isDone: boolean): void {
    const subtasks = this.getTask(taskId)?.subtasks.map((subtask) =>
      subtask.id === subtaskId ? { ...subtask, isDone } : subtask,
    );
    if (subtasks) this.patchTask(taskId, { subtasks });
  }

  /** Reads all tasks with their subtasks and assignees, ordered by id. */
  private async fetchTasks(): Promise<Task[]> {
    const { data, error } = await this.supabase
      .from('tasks')
      .select(TASK_SELECT)
      .order('id')
      .order('id', { referencedTable: 'subtasks' })
      .overrideTypes<TaskRow[], { merge: false }>();

    if (error) throw error;
    return data.map((row) => this.formatTask(row));
  }

  /** Reads one task with its subtasks and assignees. */
  private async fetchTask(id: number): Promise<Task> {
    const { data, error } = await this.supabase
      .from('tasks')
      .select(TASK_SELECT)
      .eq('id', id)
      .order('id', { referencedTable: 'subtasks' })
      .single<TaskRow>();

    if (error) throw error;
    return this.formatTask(data);
  }

  /** Inserts the task row and returns its new id. */
  private async insertTask(task: Omit<Task, 'id'>): Promise<number> {
    const { data } = await this.supabase
      .from('tasks')
      .insert(this.formatTaskColumns(task))
      .select('id')
      .single()
      .throwOnError();

    return data.id;
  }

  /** Saves subtasks and assignees of a new task and deletes the task again if that fails. */
  private async completeNewTask(id: number, task: Omit<Task, 'id'>): Promise<Task> {
    try {
      await this.saveRelations(id, task);
      return await this.fetchTask(id);
    } catch (error) {
      await this.removeTask(id);
      throw error;
    }
  }

  /** Updates the columns of the task row. */
  private async saveTaskChanges(id: number, changes: Partial<Omit<Task, 'id'>>): Promise<void> {
    const columns = this.formatTaskColumns(changes);
    await this.supabase.from('tasks').update(columns).eq('id', id).throwOnError();
  }

  /** Updates the status of the task row. */
  private async saveStatus(id: number, status: TaskStatus): Promise<void> {
    await this.supabase.from('tasks').update({ status }).eq('id', id).throwOnError();
  }

  /** Updates the done state of a subtask row. */
  private async saveSubtaskDone(id: number, isDone: boolean): Promise<void> {
    await this.supabase.from('subtasks').update({ is_done: isDone }).eq('id', id).throwOnError();
  }

  /** Deletes the task row. */
  private async removeTask(id: number): Promise<void> {
    await this.supabase.from('tasks').delete().eq('id', id).throwOnError();
  }

  /** Saves subtasks and assignees if they are part of the changes. */
  private async saveRelations(id: number, changes: Partial<Omit<Task, 'id'>>): Promise<void> {
    if (changes.subtasks) await this.saveSubtasks(id, changes.subtasks);
    if (changes.assignedTo) await this.saveAssignees(id, changes.assignedTo);
  }

  /** Deletes removed subtasks, updates stored ones and inserts new ones. */
  private async saveSubtasks(taskId: number, subtasks: Subtask[]): Promise<void> {
    const stored = subtasks.filter((subtask) => subtask.id);
    const added = subtasks.filter((subtask) => !subtask.id);

    await this.removeOldSubtasks(taskId, stored);
    if (stored.length) await this.updateSubtasks(taskId, stored);
    if (added.length) await this.insertSubtasks(taskId, added);
  }

  /** Deletes all subtasks of the task that are no longer in the list. */
  private async removeOldSubtasks(taskId: number, stored: Subtask[]): Promise<void> {
    const storedIds = stored.map((subtask) => subtask.id).join();

    await this.supabase
      .from('subtasks')
      .delete()
      .eq('task_id', taskId)
      .not('id', 'in', `(${storedIds})`)
      .throwOnError();
  }

  /** Saves the title and done state of subtasks that already exist. */
  private async updateSubtasks(taskId: number, stored: Subtask[]): Promise<void> {
    const rows = stored.map(({ id, title, isDone }) => ({
      id,
      task_id: taskId,
      title,
      is_done: isDone,
    }));
    await this.supabase.from('subtasks').upsert(rows).throwOnError();
  }

  /** Inserts new subtasks for the task. */
  private async insertSubtasks(taskId: number, added: Subtask[]): Promise<void> {
    const rows = added.map(({ title, isDone }) => ({ task_id: taskId, title, is_done: isDone }));
    await this.supabase.from('subtasks').insert(rows).throwOnError();
  }

  /** Replaces the assigned contacts of the task. */
  private async saveAssignees(taskId: number, contactIds: number[]): Promise<void> {
    await this.removeOldAssignees(taskId, contactIds);
    if (!contactIds.length) return;

    const rows = contactIds.map((contactId) => ({ task_id: taskId, contact_id: contactId }));
    await this.supabase
      .from('task_assignees')
      .upsert(rows, { ignoreDuplicates: true })
      .throwOnError();
  }

  /** Deletes all assignees of the task that are no longer selected. */
  private async removeOldAssignees(taskId: number, contactIds: number[]): Promise<void> {
    await this.supabase
      .from('task_assignees')
      .delete()
      .eq('task_id', taskId)
      .not('contact_id', 'in', `(${contactIds.join()})`)
      .throwOnError();
  }

  /** Runs a write operation, tracks the saving state and returns the fallback on errors. */
  private async runSaving<T>(operation: () => Promise<T>, fallback: T): Promise<T> {
    this.isSaving.set(true);
    try {
      return await operation();
    } catch {
      this.showError();
      return fallback;
    } finally {
      this.isSaving.set(false);
    }
  }

  /** Runs a save call and undoes the change on the board if it fails. */
  private async saveOrUndo(save: () => Promise<void>, undo: () => void): Promise<void> {
    try {
      await save();
    } catch {
      undo();
      this.showError();
    }
  }

  /** Converts task fields into database columns and trims the texts. */
  private formatTaskColumns(task: Partial<Omit<Task, 'id'>>): TaskColumns {
    return {
      title: task.title?.trim(),
      description: task.description?.trim(),
      due_date: task.dueDate,
      priority: task.priority,
      category: task.category,
      status: task.status,
    };
  }

  /** Converts a database row into a task. */
  private formatTask(row: TaskRow): Task {
    return {
      id: row.id,
      title: row.title,
      description: row.description ?? undefined,
      dueDate: row.due_date,
      priority: row.priority,
      category: row.category,
      status: row.status,
      assignedTo: row.task_assignees.map((assignee) => assignee.contact_id),
      subtasks: row.subtasks.map((subtask) => this.formatSubtask(subtask)),
    };
  }

  /** Converts a subtask row into a subtask. */
  private formatSubtask(row: SubtaskRow): Subtask {
    return { id: row.id, title: row.title, isDone: row.is_done };
  }

  /** Shows the general error toast. */
  private showError(): void {
    this.toastService.showToast('Something went wrong. Please try again.');
  }
}
