import { Component, input } from '@angular/core';

/** Visual style of the shared button. */
export type ButtonVariant = 'primary' | 'secondary';

/** Gives a native button the look of the Join buttons. */
@Component({
  host: {
    '[attr.variant]': 'variant()',
  },
  selector: 'button[appButton]',
  styleUrl: './button.scss',
  templateUrl: './button.html',
})
export class Button {
  readonly variant = input<ButtonVariant>('primary');
}
