import { Component, inject, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { LanguageService } from '../../../core/services/language';
import { LANGUAGE_OPTIONS } from '../../models/language.data';

/** The switch between German and English. */
@Component({
  host: {
    '[class.is-inverse]': 'isInverse()',
  },
  imports: [TranslatePipe],
  selector: 'app-language-switch',
  styleUrl: './language-switch.scss',
  templateUrl: './language-switch.html',
})
export class LanguageSwitch {
  protected readonly languageService = inject(LanguageService);
  protected readonly options = LANGUAGE_OPTIONS;
  /** Whether the switch uses light colors for a dark background. */
  readonly isInverse = input(false);
}
