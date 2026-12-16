import { Service, effect, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { LanguageCode } from '../../shared/models/language.model';
import { LanguageService } from './language';

const TITLE_PREFIX = 'Join | ';

@Service()
export class TranslatedTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly translateService = inject(TranslateService);
  private readonly languageService = inject(LanguageService);
  private readonly titleKey = signal<string | undefined>(undefined);

  constructor() {
    super();
    effect(() => this.setPageTitle(this.titleKey(), this.languageService.language()));
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.titleKey.set(this.buildTitle(snapshot));
  }

  private setPageTitle(key: string | undefined, language: LanguageCode): void {
    if (!key) return;
    this.title.setTitle(TITLE_PREFIX + this.translateService.instant(key, undefined, language));
  }
}
