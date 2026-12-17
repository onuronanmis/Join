import { Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { LanguageService } from '../../core/services/language';
import { TextPage } from '../../shared/components/text-page/text-page';

/** The privacy policy page. */
@Component({
  imports: [TextPage, TranslatePipe],
  selector: 'app-privacy-policy',
  styleUrl: './privacy-policy.scss',
  templateUrl: './privacy-policy.html',
})
export class PrivacyPolicy {
  protected readonly language = inject(LanguageService).language;
}
