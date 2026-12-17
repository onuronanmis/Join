import { Component, computed, inject, input } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { LanguageService } from '../../../core/services/language';
import { LANGUAGE_OPTIONS } from '../../models/language.data';

/** A translated text that keeps its width when the language changes. */
@Component({
  selector: 'app-stable-text',
  styleUrl: './stable-text.scss',
  templateUrl: './stable-text.html',
})
export class StableText {
  private readonly translateService = inject(TranslateService);
  private readonly languageService = inject(LanguageService);

  /** The translation key of the text. */
  readonly key = input.required<string>();

  /** The text in every language, so the longest one sets the width. Only the active one is visible. */
  protected readonly variants = computed(() =>
    LANGUAGE_OPTIONS.map(({ code }) => ({
      code,
      text: this.translateService.instant(this.key(), undefined, code),
      isActive: code === this.languageService.language(),
    })),
  );
}
