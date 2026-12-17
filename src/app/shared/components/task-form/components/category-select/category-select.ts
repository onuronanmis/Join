import { Component, ElementRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { map, startWith, switchMap } from 'rxjs';
import { CATEGORIES } from '../../../../models/task.data';
import { TaskCategory } from '../../../../models/task.model';

/** A dropdown for the category of a task. */
@Component({
  host: {
    '(document:click)': 'handleDocumentClick($event)',
    '(keydown.escape)': 'handleEscape($event)',
  },
  imports: [TranslatePipe],
  selector: 'app-category-select',
  styleUrl: './category-select.scss',
  templateUrl: './category-select.html',
})
export class CategorySelect {
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly field = viewChild.required<ElementRef<HTMLButtonElement>>('field');

  /** The form control with the category, or `null` if none is selected. */
  readonly control = input.required<FormControl<TaskCategory | null>>();

  protected readonly categories = CATEGORIES;
  protected readonly isOpen = signal(false);

  /** The value and error state of the form control. */
  private readonly controlState = toSignal(
    toObservable(this.control).pipe(
      switchMap((control) =>
        control.events.pipe(
          startWith(null),
          map(() => ({ value: control.value, hasError: control.touched && control.invalid })),
        ),
      ),
    ),
    { initialValue: { value: null, hasError: false } },
  );

  /** The selected category value, or `null` if none is selected. */
  protected readonly selectedValue = computed(() => this.controlState().value);

  /** Whether the field was touched and is invalid. */
  protected readonly hasError = computed(() => this.controlState().hasError);

  /** The translation key of the selected category, if there is one. */
  protected readonly selectedLabelKey = computed(
    () => CATEGORIES.find((category) => category.value === this.selectedValue())?.labelKey,
  );

  /**
   * Closes the list when the click target lies outside the component.
   * @param event The document click event.
   */
  protected handleDocumentClick(event: MouseEvent): void {
    if (!this.isOpen() || this.elementRef.nativeElement.contains(event.target as Node)) {
      return;
    }
    this.closeList();
  }

  /**
   * Closes the open list without closing the overlay and focuses the field.
   * @param event The Escape key event.
   */
  protected handleEscape(event: Event): void {
    if (!this.isOpen()) {
      return;
    }
    event.stopPropagation();
    this.closeList();
    this.field().nativeElement.focus();
  }

  /** Opens or closes the category list. */
  protected toggleList(): void {
    if (this.isOpen()) {
      this.closeList();
      return;
    }
    this.isOpen.set(true);
  }

  /**
   * Stores the category in the form control and closes the list.
   * @param value The selected category.
   */
  protected selectCategory(value: TaskCategory): void {
    this.control().setValue(value);
    this.control().markAsDirty();
    this.closeList();
    this.field().nativeElement.focus();
  }

  /** Closes the list and marks the control as touched, so that errors become visible. */
  private closeList(): void {
    this.isOpen.set(false);
    this.control().markAsTouched();
  }
}
