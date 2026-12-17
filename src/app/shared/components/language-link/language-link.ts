import { Component, computed, inject } from '@angular/core';
import { LanguageService } from '../../../core/services/language';
import { LANGUAGE_OPTIONS } from '../../models/language.data';

/** A link-like button that switches to the other language, used on the pages before the login. */
@Component({
  selector: 'app-language-link',
  styleUrl: './language-link.scss',
  templateUrl: './language-link.html',
})
export class LanguageLink {
  private readonly languageService = inject(LanguageService);

  /** The language that is not active. */
  protected readonly otherLanguage = computed(
    () => LANGUAGE_OPTIONS.filter(({ code }) => code !== this.languageService.language())[0],
  );

  /** Switches to the other language. */
  protected toggleLanguage(): void {
    this.languageService.setLanguage(this.otherLanguage().code);
  }
}
