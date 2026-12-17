import { Location } from '@angular/common';
import { Component, DOCUMENT, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  imports: [TranslatePipe],
  selector: 'app-text-page',
  styleUrl: './text-page.scss',
  templateUrl: './text-page.html',
})
export class TextPage {
  readonly heading = input.required<string>();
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
