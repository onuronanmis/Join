import { DOCUMENT, Service, inject, signal } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { Observable, catchError, forkJoin, of, switchMap } from 'rxjs';
import { LanguageCode } from '../../shared/models/language.model';

const LANGUAGE_STORAGE_KEY = 'join-language';
const DEFAULT_LANGUAGE: LanguageCode = 'en';
const LANGUAGES: readonly LanguageCode[] = ['de', 'en'];

@Service()
export class LanguageService {
  private readonly document = inject(DOCUMENT);
  private readonly translateService = inject(TranslateService);
  private readonly selectedLanguage = signal<LanguageCode>(DEFAULT_LANGUAGE);

  readonly language = this.selectedLanguage.asReadonly();

  init(): Observable<unknown> {
    return this.loadTranslations().pipe(
      switchMap(() => this.translateService.setFallbackLang(DEFAULT_LANGUAGE)),
      switchMap(() => this.applyLanguage(this.loadLanguage())),
      catchError(() => of(null)),
    );
  }

  setLanguage(language: LanguageCode): void {
    if (language === this.language()) return;
    this.applyLanguage(language);
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  }

  private loadTranslations(): Observable<unknown> {
    return forkJoin(LANGUAGES.map((language) => this.translateService.reloadLang(language)));
  }

  private applyLanguage(language: LanguageCode): Observable<unknown> {
    this.selectedLanguage.set(language);
    this.document.documentElement.lang = language;
    return this.translateService.use(language);
  }

  private loadLanguage(): LanguageCode {
    const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return LANGUAGES.find((language) => language === stored) ?? DEFAULT_LANGUAGE;
  }
}
