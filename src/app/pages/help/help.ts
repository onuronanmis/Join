import { Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { LanguageService } from '../../core/services/language';
import { TextPage } from '../../shared/components/text-page/text-page';

/** The help page that explains how to use Join. */
@Component({
  imports: [TextPage, TranslatePipe],
  selector: 'app-help',
  styleUrl: './help.scss',
  templateUrl: './help.html',
})
export class Help {
  protected readonly language = inject(LanguageService).language;
}
