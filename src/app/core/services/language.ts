import { DOCUMENT, Service, inject, signal } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { Observable, catchError, forkJoin, of, switchMap } from 'rxjs';
import { LanguageCode } from '../../shared/models/language.model';

const LANGUAGE_STORAGE_KEY = 'join-language';
const DEFAULT_LANGUAGE: LanguageCode = 'en';
const LANGUAGES: readonly LanguageCode[] = ['de', 'en'];

/** Manages the language of the app and remembers the choice in the browser. */
@Service()
export class LanguageService {
  private readonly document = inject(DOCUMENT);
  private readonly translateService = inject(TranslateService);
  private readonly selectedLanguage = signal<LanguageCode>(DEFAULT_LANGUAGE);

  /** The active language. */
  readonly language = this.selectedLanguage.asReadonly();

  /**
   * Loads all translations and applies the saved language. A failed request does not stop the app.
   * @returns An observable that the app waits for before it starts.
   */
  init(): Observable<unknown> {
    return this.loadTranslations().pipe(
      switchMap(() => this.translateService.setFallbackLang(DEFAULT_LANGUAGE)),
      switchMap(() => this.applyLanguage(this.loadLanguage())),
      catchError(() => of(null)),
    );
  }

  /**
   * Switches the language and remembers it in the browser.
   * @param language The language to use.
   */
  setLanguage(language: LanguageCode): void {
    if (language === this.language()) return;
    this.applyLanguage(language);
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  }

  /**
   * Loads the texts of all languages, so switching needs no further request.
   * @returns An observable that emits once all texts are loaded.
   */
  private loadTranslations(): Observable<unknown> {
    return forkJoin(LANGUAGES.map((language) => this.translateService.reloadLang(language)));
  }

  /**
   * Sets the language of the texts and the `lang` attribute of the page.
   * @param language The language to use.
   * @returns An observable that emits once the texts are in use.
   */
  private applyLanguage(language: LanguageCode): Observable<unknown> {
    this.selectedLanguage.set(language);
    this.document.documentElement.lang = language;
    return this.translateService.use(language);
  }

  /**
   * Reads the saved language from the browser.
   * @returns The saved language, or the default language if none is saved.
   */
  private loadLanguage(): LanguageCode {
    const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return LANGUAGES.find((language) => language === stored) ?? DEFAULT_LANGUAGE;
  }
}
