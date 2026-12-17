import { Service, effect, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { LanguageCode } from '../../shared/models/language.model';
import { LanguageService } from './language';

const TITLE_PREFIX = 'Join | ';

/** Translates the page titles of the routes and adds the prefix `Join | `. */
@Service()
export class TranslatedTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly translateService = inject(TranslateService);
  private readonly languageService = inject(LanguageService);
  private readonly titleKey = signal<string | undefined>(undefined);

  /** Updates the page title whenever the page or the language changes. */
  constructor() {
    super();
    effect(() => this.setPageTitle(this.titleKey(), this.languageService.language()));
  }

  /**
   * Stores the title key of the opened page. Called by the router after each navigation.
   * @param snapshot The router state after the navigation.
   */
  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.titleKey.set(this.buildTitle(snapshot));
  }

  /**
   * Writes the translated page title into the browser tab.
   * @param key The translation key of the title, or `undefined` if the page has none.
   * @param language The language of the title.
   */
  private setPageTitle(key: string | undefined, language: LanguageCode): void {
    if (!key) return;
    this.title.setTitle(TITLE_PREFIX + this.translateService.instant(key, undefined, language));
  }
}
