import { Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { LanguageService } from '../../core/services/language';
import { TextPage } from '../../shared/components/text-page/text-page';

/** The legal notice page. */
@Component({
  imports: [TextPage, TranslatePipe],
  selector: 'app-legal-notice',
  styleUrl: './legal-notice.scss',
  templateUrl: './legal-notice.html',
})
export class LegalNotice {
  protected readonly language = inject(LanguageService).language;
}
