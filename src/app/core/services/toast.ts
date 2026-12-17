import { Injectable, signal } from '@angular/core';

/** Controls the short message that confirms an action or reports an error. */
@Injectable({
  providedIn: 'root',
})
export class ToastService {
  /** The translation key or text of the visible toast, or an empty string if none is shown. */
  readonly message = signal('');
  /** The path of the icon next to the message, if there is one. */
  readonly icon = signal<string | undefined>(undefined);
  private timeoutId: ReturnType<typeof setTimeout> | null = null;

  /**
   * Shows a toast message for 1.5 seconds and replaces a message that is still visible.
   * @param text The translation key of the message. A text without a key is shown as it is.
   * @param icon Optional path of an icon shown to the right of the text.
   */
  showToast(text: string, icon?: string): void {
    if (this.timeoutId !== null) clearTimeout(this.timeoutId);

    this.message.set(text);
    this.icon.set(icon);
    this.timeoutId = setTimeout(() => {
      this.message.set('');
      this.icon.set(undefined);
      this.timeoutId = null;
    }, 1500);
  }
}
