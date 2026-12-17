import { CdkTrapFocus } from '@angular/cdk/a11y';
import {
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  afterNextRender,
  contentChild,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { CanLeave } from '../../../core/guards/unsaved-changes';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';
import { UnsavedChanges } from './unsaved-changes';

export type OverlayVariant = 'contact' | 'plain';

@Component({
  host: {
    '[attr.title]': 'null',
    '[class.is-closing]': 'isClosing()',
    '(mousedown)': 'rememberBackdropPress($event)',
    '(click)': 'closeOnBackdropClick($event)',
    '(document:keydown.escape)': 'requestClose()',
    '(animationend)': 'finishClosing($event)',
  },
  imports: [CdkTrapFocus, ConfirmDialog, TranslatePipe],
  selector: 'app-overlay',
  styleUrl: './overlay.scss',
  templateUrl: './overlay.html',
})
export class Overlay implements CanLeave {
  readonly title = input.required<string>();
  readonly subtitle = input<string>();
  readonly variant = input<OverlayVariant>('contact');
  readonly closed = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLElement>>('dialog');
  private readonly form = contentChild(UnsavedChanges, { descendants: true });
  private readonly previousFocus = inject(DOCUMENT).activeElement;
  private wasPressedOnBackdrop = false;
  private resolveLeave?: (canLeave: boolean) => void;

  protected readonly isClosing = signal(false);
  protected readonly isDiscardConfirmOpen = signal(false);

  /** Moves the focus into the dialog after it is rendered and back to the opener when closed. */
  constructor() {
    afterNextRender(() => this.dialog().nativeElement.focus({ preventScroll: true }));
    inject(DestroyRef).onDestroy(() => this.restoreFocus());
  }

  /** Moves the focus back to the element that opened the overlay. */
  private restoreFocus(): void {
    if (this.previousFocus instanceof HTMLElement) this.previousFocus.focus();
  }

  /**
   * Remembers whether the mouse was pressed on the backdrop.
   * Dragging out of the dialog therefore does not close it.
   * @param event The mousedown event.
   */
  protected rememberBackdropPress(event: MouseEvent): void {
    this.wasPressedOnBackdrop = event.target === event.currentTarget;
  }

  /**
   * Closes the overlay when the click started and ended on the backdrop.
   * @param event The click event.
   */
  protected closeOnBackdropClick(event: MouseEvent): void {
    if (this.wasPressedOnBackdrop && event.target === event.currentTarget) {
      void this.requestClose();
    }
  }

  /** Closes the overlay, unless the user wants to keep editing unsaved changes. */
  protected async requestClose(): Promise<void> {
    if (this.isClosing()) return;
    if (await this.canLeave()) this.close();
  }

  /**
   * Asks for confirmation if the form inside the overlay has unsaved changes.
   * @returns `true` if the overlay can be closed, or a promise with the answer of the user.
   */
  canLeave(): boolean | Promise<boolean> {
    if (this.isClosing() || !this.form()?.hasUnsavedChanges()) return true;
    this.isDiscardConfirmOpen.set(true);
    return new Promise((resolve) => (this.resolveLeave = resolve));
  }

  /**
   * Closes the confirmation and passes the answer on.
   * @param canLeave `true` if the changes may be discarded.
   */
  protected answerLeave(canLeave: boolean): void {
    this.isDiscardConfirmOpen.set(false);
    this.resolveLeave?.(canLeave);
  }

  /** Starts the slide-out of the plain variant. Other variants close at once. */
  private close(): void {
    if (this.variant() !== 'plain') {
      this.closed.emit();
      return;
    }
    this.isClosing.set(true);
  }

  /**
   * Reports the overlay as closed once the backdrop has faded out.
   * @param event The animationend event.
   */
  protected finishClosing(event: AnimationEvent): void {
    if (this.isClosing() && event.target === event.currentTarget) this.closed.emit();
  }
}
