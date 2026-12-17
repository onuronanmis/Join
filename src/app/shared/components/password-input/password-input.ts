import { Component, computed, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { startWith, switchMap } from 'rxjs';

/** A password field with a button that shows or hides the password. */
@Component({
  imports: [ReactiveFormsModule, TranslatePipe],
  selector: 'app-password-input',
  styleUrl: './password-input.scss',
  templateUrl: './password-input.html',
})
export class PasswordInput {
  readonly control = input.required<FormControl<string>>();
  readonly inputId = input.required<string>();
  readonly name = input('password');
  readonly placeholder = input('passwordInput.password');
  readonly autocomplete = input('current-password');
  /** Whether the field is marked as invalid. */
  readonly hasError = input(false);
  /** The id of the element that describes the field, like its error message. */
  readonly describedBy = input<string>();

  /** The current text of the form control. */
  private readonly value = toSignal(
    toObservable(this.control).pipe(
      switchMap((control) => control.valueChanges.pipe(startWith(control.value))),
    ),
    { initialValue: '' },
  );

  /** Whether the field contains text. */
  protected readonly hasText = computed(() => this.value().length > 0);
  /** Whether the password is shown as plain text. */
  protected readonly isVisible = signal(false);
  /** The type of the field: `text` while the password is shown, otherwise `password`. */
  protected readonly inputType = computed(() =>
    this.isVisible() && this.hasText() ? 'text' : 'password',
  );

  /** Shows or hides the password. */
  protected toggleVisibility(): void {
    this.isVisible.update((isVisible) => !isVisible);
  }
}
