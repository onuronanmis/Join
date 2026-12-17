import { Component, computed, input } from '@angular/core';
import { AvatarSize } from '../../models/avatar.model';

/** A round avatar with the initials of a contact, or a grey placeholder without a name. */
@Component({
  host: {
    'aria-hidden': 'true',
    '[class]': 'size()',
    '[class.placeholder]': 'isPlaceholder()',
    '[style.background-color]': 'color()',
  },
  imports: [],
  selector: 'app-avatar',
  styleUrl: './avatar.scss',
  templateUrl: './avatar.html',
})
export class Avatar {
  readonly name = input<string>();
  readonly color = input<string>();
  readonly size = input<AvatarSize>('medium');

  /** Whether the grey placeholder is shown because there is no name. */
  protected readonly isPlaceholder = computed(() => !this.name()?.trim());

  /** The initials of the first and last name in uppercase. */
  protected readonly initials = computed(() => {
    const [first = '', ...rest] = (this.name() ?? '').trim().split(/\s+/);
    return (first.charAt(0) + (rest.at(-1) ?? '').charAt(0)).toUpperCase();
  });
}
