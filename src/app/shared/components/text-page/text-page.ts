import { Location } from '@angular/common';
import { Component, inject, input } from '@angular/core';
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

  /** Goes back to the previous page. */
  protected navigateBack(): void {
    this.location.back();
  }
}
