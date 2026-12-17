import { Location } from '@angular/common';
import { Component, DOCUMENT, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

/** The frame for text pages like help and the legal pages, with a heading and a back button. */
@Component({
  imports: [TranslatePipe],
  selector: 'app-text-page',
  styleUrl: './text-page.scss',
  templateUrl: './text-page.html',
})
export class TextPage {
  readonly heading = input.required<string>();
  /** Whether the back button is also shown on desktop, not only on smaller screens. */
  readonly isBackVisibleOnDesktop = input(false);

  private readonly location = inject(Location);
  private readonly router = inject(Router);
  private readonly navigation = inject(DOCUMENT).defaultView?.navigation;

  /** Goes back to the previous page, or to the start page if there is none. */
  protected navigateBack(): void {
    if (this.navigation?.canGoBack === false) {
      void this.router.navigateByUrl('/');
      return;
    }
    this.location.back();
  }
}
