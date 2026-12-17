import { Component, ElementRef, effect, input, signal, viewChild } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { startWith, switchMap } from 'rxjs';
import { Subtask } from '../../../../models/subtask.model';

/** The input for new subtasks and the list to edit and delete them. */
@Component({
  imports: [TranslatePipe],
  selector: 'app-subtask-list',
  styleUrl: './subtask-list.scss',
  templateUrl: './subtask-list.html',
})
export class SubtaskList {
  readonly control = input.required<FormControl<Subtask[]>>();
  /** The text of the new subtask. */
  protected readonly draft = signal('');
  /** The position of the subtask that is being edited, or `null` if there is none. */
  protected readonly editingIndex = signal<number | null>(null);
  /** The changed text of the subtask that is being edited. */
  protected readonly editDraft = signal('');
  /** The subtasks stored in the form control. */
  protected readonly subtasks = toSignal(
    toObservable(this.control).pipe(
      switchMap((control) => control.valueChanges.pipe(startWith(control.value))),
    ),
    { initialValue: [] },
  );

  private readonly editField = viewChild<ElementRef<HTMLInputElement>>('editField');

  /** Moves the focus into the edit field as soon as it is rendered. */
  constructor() {
    effect(() => this.editField()?.nativeElement.focus());
  }

  /**
   * Adds the subtask on Enter without submitting the task form.
   * @param event The keydown event.
   */
  protected handleEnter(event: Event): void {
    event.preventDefault();
    this.addSubtask();
  }

  /** Adds the typed text as a new subtask and clears the field. */
  protected addSubtask(): void {
    const title = this.draft().trim();
    if (!title) {
      return;
    }
    this.updateSubtasks([...this.control().value, { title, isDone: false }]);
    this.clearDraft();
  }

  /** Clears the input field. */
  protected clearDraft(): void {
    this.draft.set('');
  }

  /**
   * Opens the edit field of a subtask.
   * @param index The position of the subtask in the list.
   */
  protected startEdit(index: number): void {
    this.editDraft.set(this.control().value[index].title);
    this.editingIndex.set(index);
  }

  /**
   * Saves the edited subtask on Enter without submitting the task form.
   * @param event The keydown event.
   * @param index The position of the subtask in the list.
   */
  protected handleEditEnter(event: Event, index: number): void {
    event.preventDefault();
    this.saveEdit(index);
  }

  /**
   * Saves the edited title, or deletes the subtask if the title is empty.
   * @param index The position of the subtask in the list.
   */
  protected saveEdit(index: number): void {
    const title = this.editDraft().trim();
    if (!title) {
      this.deleteSubtask(index);
      return;
    }
    const subtasks = this.control().value.map((subtask, subtaskIndex) =>
      subtaskIndex === index ? { ...subtask, title } : subtask,
    );
    this.updateSubtasks(subtasks);
    this.cancelEdit();
  }

  /** Closes the edit field without saving. */
  protected cancelEdit(): void {
    this.editingIndex.set(null);
  }

  /**
   * Checks whether a subtask was typed or edited but not saved yet.
   * @returns `true` if there is unsaved input.
   */
  hasPendingInput(): boolean {
    const index = this.editingIndex();
    const isEditChanged =
      index !== null && this.editDraft().trim() !== this.control().value[index].title;
    return !!this.draft().trim() || isEditChanged;
  }

  /** Saves an open edit and adds the typed subtask. */
  savePendingInput(): void {
    const index = this.editingIndex();
    if (index !== null) this.saveEdit(index);
    this.addSubtask();
  }

  /**
   * Deletes a subtask and closes the edit field.
   * @param index The position of the subtask in the list.
   */
  protected deleteSubtask(index: number): void {
    const subtasks = this.control().value.filter((_, subtaskIndex) => subtaskIndex !== index);
    this.updateSubtasks(subtasks);
    this.cancelEdit();
  }

  /**
   * Stores the new list in the form control.
   * @param subtasks The new list of subtasks.
   */
  private updateSubtasks(subtasks: Subtask[]): void {
    this.control().setValue(subtasks);
    this.control().markAsDirty();
  }
}
