import {
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Button } from '../button/button';

@Component({
  imports: [Button, TranslatePipe],
  selector: 'app-confirm-dialog',
  styleUrl: './confirm-dialog.scss',
  templateUrl: './confirm-dialog.html',
})
export class ConfirmDialog {
  readonly heading = input.required<string>();
  readonly message = input.required<string>();
  readonly confirmLabel = input('confirmDialog.delete');
  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly previousFocus = inject(DOCUMENT).activeElement;
  private wasPressedOnBackdrop = false;

  /** Opens the dialog after the first render and gives the focus back when it closes. */
  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
    inject(DestroyRef).onDestroy(() => this.restoreFocus());
  }

  /**
   * Reports Escape as cancel and leaves closing the dialog to the parent.
   * @param event The cancel event of the dialog.
   */
  protected handleCancel(event: Event): void {
    event.preventDefault();
    this.cancelled.emit();
  }

  /**
   * Remembers whether the mouse was pressed on the backdrop.
   * @param event The mousedown event on the dialog.
   */
  protected rememberBackdropPress(event: MouseEvent): void {
    this.wasPressedOnBackdrop = event.target === event.currentTarget;
  }

  /**
   * Cancels when the mouse was pressed and released on the backdrop.
   * @param event The click event on the dialog.
   */
  protected closeOnBackdropClick(event: MouseEvent): void {
    if (this.wasPressedOnBackdrop && event.target === event.currentTarget) this.cancelled.emit();
  }

  /** Moves the focus back to the element that was focused before the dialog opened. */
  private restoreFocus(): void {
    if (this.previousFocus instanceof HTMLElement) this.previousFocus.focus();
  }
}
